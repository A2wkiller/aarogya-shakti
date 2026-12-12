import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Doctor, DoctorStatus, Facility, HealthConditionRow, OtpRecord, Patient, PrescriptionRow,
  QueueToken, Staff, Store, TokenStatus,
} from './types';

/**
 * Postgres adapter for the tables in schema.sql.
 *
 * It uses the service-role key, which bypasses RLS by design: every table has
 * RLS enabled with no permissive policy for anon/authenticated, so the only way
 * to read or write is through these server routes.
 *
 * This adapter is exercised by the same Store contract as the memory adapter,
 * but it has not been run against a live Supabase project (none was available
 * when this was written). Treat it as unverified until you run it once.
 */
export function createSupabaseStore(url: string, serviceRoleKey: string): Store {
  const db: SupabaseClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const fail = (context: string, error: { message: string } | null) => {
    if (error) throw new Error(`${context}: ${error.message}`);
  };

  const mapToken = (row: Record<string, unknown>): QueueToken => ({
    id: String(row.id),
    tokenNumber: Number(row.token_number),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    facilityId: String(row.facility_id),
    doctorId: String(row.doctor_id),
    slotTime: String(row.slot_time),
    status: row.status as TokenStatus,
    isEmergency: Boolean(row.is_emergency),
    emergencyReason: (row.emergency_reason as string | null) ?? null,
    checkedIn: Boolean(row.checked_in),
    priority: Number(row.priority ?? 0),
    createdAt: String(row.created_at),
  });

  const mapDoctor = (row: Record<string, unknown>): Doctor => ({
    id: String(row.id),
    facilityId: String(row.facility_id),
    staffId: String(row.staff_id),
    name: String(row.name),
    department: String(row.department),
    cabin: (row.cabin as string) ?? undefined,
    status: (row.status as DoctorStatus) ?? 'in',
    awayReason: (row.away_reason as string | null) ?? null,
    estimatedReturn: (row.estimated_return as string | null) ?? null,
  });

  const activeQueue = (facilityId: string, doctorId?: string) => {
    let q = db.from('tokens').select('*').eq('facility_id', facilityId).not('status', 'in', '("done","skipped")');
    if (doctorId) q = q.eq('doctor_id', doctorId);
    return q.order('priority', { ascending: false }).order('token_number', { ascending: true });
  };

  return {
    kind: 'supabase',

    async getFacilityByCode(code) {
      const { data, error } = await db.from('facilities').select('id, code, name').ilike('code', code.trim()).maybeSingle();
      fail('getFacilityByCode', error);
      return data ? ({ id: data.id, code: data.code, name: data.name } as Facility) : null;
    },
    async listFacilities() {
      const { data, error } = await db.from('facilities').select('id, code, name');
      fail('listFacilities', error);
      return (data ?? []) as Facility[];
    },
    async getStaff(facilityId, staffId) {
      const { data, error } = await db
        .from('staff')
        .select('id, facility_id, staff_id, name, role, doctor_id')
        .eq('facility_id', facilityId)
        .ilike('staff_id', staffId.trim())
        .maybeSingle();
      fail('getStaff', error);
      if (!data) return null;
      return {
        id: data.id, facilityId: data.facility_id, staffId: data.staff_id,
        name: data.name, role: data.role, doctorId: data.doctor_id ?? undefined,
      } as Staff;
    },
    async getPatientByMobile(mobile) {
      const { data, error } = await db.from('patients').select('*').eq('mobile', mobile).maybeSingle();
      fail('getPatientByMobile', error);
      if (!data) return null;
      return {
        id: data.id, mobile: data.mobile, name: data.name, age: data.age,
        bloodGroup: data.blood_group ?? undefined, conditions: [], allergies: (data.allergies ?? []) as string[],
      } as Patient;
    },
    async getPatientById(id) {
      const { data, error } = await db.from('patients').select('*').eq('id', id).maybeSingle();
      fail('getPatientById', error);
      if (!data) return null;
      return {
        id: data.id, mobile: data.mobile, name: data.name, age: data.age,
        bloodGroup: data.blood_group ?? undefined, conditions: [], allergies: (data.allergies ?? []) as string[],
      } as Patient;
    },
    async upsertPatient({ mobile, name, age }) {
      const { data, error } = await db
        .from('patients')
        .upsert({ mobile, name, age }, { onConflict: 'mobile' })
        .select()
        .single();
      fail('upsertPatient', error);
      return { id: data.id, mobile: data.mobile, name: data.name, age: data.age, conditions: [], allergies: (data.allergies ?? []) as string[] } as Patient;
    },
    async getDoctor(id) {
      const { data, error } = await db.from('doctors').select('*').eq('id', id).maybeSingle();
      fail('getDoctor', error);
      return data ? mapDoctor(data) : null;
    },
    async listDoctors(facilityId) {
      const { data, error } = await db.from('doctors').select('*').eq('facility_id', facilityId);
      fail('listDoctors', error);
      return (data ?? []).map(mapDoctor);
    },
    async updateDoctorStatus(id, status, estimatedReturn) {
      const { data, error } = await db
        .from('doctors')
        .update({ status, away_reason: status === 'in' ? null : status, estimated_return: estimatedReturn ?? null })
        .eq('id', id)
        .select()
        .maybeSingle();
      fail('updateDoctorStatus', error);
      return data ? mapDoctor(data) : null;
    },
    async listTokens(facilityId, doctorId) {
      const { data, error } = await activeQueue(facilityId, doctorId);
      fail('listTokens', error);
      return (data ?? []).map(mapToken);
    },
    async listTokensForPatient(patientId) {
      const { data, error } = await db
        .from('tokens').select('*').eq('patient_id', patientId)
        .order('created_at', { ascending: false }).limit(20);
      fail('listTokensForPatient', error);
      return (data ?? []).map(mapToken);
    },
    async getToken(id) {
      const { data, error } = await db.from('tokens').select('*').eq('id', id).maybeSingle();
      fail('getToken', error);
      return data ? mapToken(data) : null;
    },
    async createToken({ patientId, patientName, facilityId, doctorId, slotTime, isEmergency, emergencyReason }) {
      const { data: tokenNumber, error: seqError } = await db.rpc('claim_token_number', {
        p_facility: facilityId, p_doctor: doctorId,
      });
      fail('claim_token_number', seqError);
      const { data, error } = await db
        .from('tokens')
        .insert({
          token_number: tokenNumber,
          patient_id: patientId,
          patient_name: patientName,
          facility_id: facilityId,
          doctor_id: doctorId,
          slot_time: slotTime ?? new Date().toISOString(),
          status: 'waiting',
          is_emergency: Boolean(isEmergency),
          emergency_reason: emergencyReason ?? null,
          priority: isEmergency ? 1 : 0,
        })
        .select()
        .single();
      fail('createToken', error);
      return mapToken(data);
    },
    async updateTokenStatus(id, status) {
      const { data, error } = await db.from('tokens').update({ status }).eq('id', id).select().maybeSingle();
      fail('updateTokenStatus', error);
      return data ? mapToken(data) : null;
    },
    async promoteEmergency(id, reason) {
      const { data, error } = await db
        .from('tokens')
        .update({ is_emergency: true, emergency_reason: reason, priority: 1, status: 'waiting' })
        .eq('id', id)
        .select()
        .maybeSingle();
      fail('promoteEmergency', error);
      return data ? mapToken(data) : null;
    },
    async advanceQueue(facilityId, doctorId) {
      const { data: changed, error } = await db.rpc('advance_queue', { p_facility: facilityId, p_doctor: doctorId });
      fail('advance_queue', error);
      const { data: queue, error: listError } = await activeQueue(facilityId, doctorId);
      fail('advanceQueue:list', listError);
      return { changed: (changed ?? []).map(mapToken), queue: (queue ?? []).map(mapToken) };
    },
    async saveOtp(record: OtpRecord) {
      const { error } = await db.from('otp_codes').upsert({
        key: record.key,
        code_hash: record.codeHash,
        expires_at: new Date(record.expiresAt).toISOString(),
        attempts: record.attempts,
        created_at: new Date(record.createdAt).toISOString(),
        last_sent_at: new Date(record.lastSentAt).toISOString(),
        sends_this_hour: record.sendsThisHour,
        hour_started_at: new Date(record.hourStartedAt).toISOString(),
      });
      fail('saveOtp', error);
    },
    async getOtp(key) {
      const { data, error } = await db.from('otp_codes').select('*').eq('key', key).maybeSingle();
      fail('getOtp', error);
      if (!data) return null;
      return {
        key: data.key,
        codeHash: data.code_hash,
        expiresAt: new Date(data.expires_at).getTime(),
        attempts: data.attempts,
        createdAt: new Date(data.created_at).getTime(),
        lastSentAt: new Date(data.last_sent_at).getTime(),
        sendsThisHour: data.sends_this_hour,
        hourStartedAt: new Date(data.hour_started_at).getTime(),
      } as OtpRecord;
    },
    async deleteOtp(key) {
      const { error } = await db.from('otp_codes').delete().eq('key', key);
      fail('deleteOtp', error);
    },
    async listConditions(patientId) {
      const { data, error } = await db
        .from('health_conditions').select('id, label, noted_at').eq('patient_id', patientId)
        .order('noted_at', { ascending: false });
      fail('listConditions', error);
      return (data ?? []).map((r) => ({ id: r.id, label: r.label, notedAt: r.noted_at })) as HealthConditionRow[];
    },
    async listPrescriptions(patientId) {
      const { data, error } = await db
        .from('prescriptions').select('id, issued_at, doctor_name, items').eq('patient_id', patientId)
        .order('issued_at', { ascending: false });
      fail('listPrescriptions', error);
      return (data ?? []).map((r) => ({ id: r.id, issuedAt: r.issued_at, doctorName: r.doctor_name, items: r.items ?? [] })) as PrescriptionRow[];
    },
  };
}
