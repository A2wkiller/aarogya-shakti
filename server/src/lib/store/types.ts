export type Role = 'PATIENT' | 'DOCTOR' | 'CLERK';
export type TokenStatus = 'waiting' | 'called' | 'inside' | 'done' | 'skipped';
export type DoctorStatus = 'in' | 'away_operation' | 'away_emergency' | 'break' | 'ended';

export interface Facility {
  id: string;
  code: string;
  name: string;
}

export interface Staff {
  id: string;
  facilityId: string;
  staffId: string;
  name: string;
  role: 'DOCTOR' | 'CLERK';
  doctorId?: string;
}

export interface Doctor {
  id: string;
  facilityId: string;
  staffId: string;
  name: string;
  department: string;
  cabin?: string;
  status: DoctorStatus;
  awayReason?: string | null;
  estimatedReturn?: string | null;
}

export interface Patient {
  id: string;
  mobile: string;
  name: string;
  age: number;
  bloodGroup?: string;
  conditions: string[];
  allergies: string[];
}

export interface QueueToken {
  id: string;
  tokenNumber: number;
  patientId: string;
  patientName: string;
  facilityId: string;
  doctorId: string;
  slotTime: string;
  status: TokenStatus;
  isEmergency: boolean;
  emergencyReason?: string | null;
  checkedIn: boolean;
  priority: number;
  createdAt: string;
}

export interface OtpRecord {
  key: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
  lastSentAt: number;
  sendsThisHour: number;
  hourStartedAt: number;
}

export interface HealthConditionRow {
  id: string;
  label: string;
  notedAt: string;
}

export interface PrescriptionRow {
  id: string;
  issuedAt: string;
  doctorName: string;
  items: { drug: string; dose: string; duration: string }[];
}

export interface Store {
  readonly kind: 'memory' | 'supabase';
  getFacilityByCode(code: string): Promise<Facility | null>;
  listFacilities(): Promise<Facility[]>;
  getStaff(facilityId: string, staffId: string): Promise<Staff | null>;
  getPatientByMobile(mobile: string): Promise<Patient | null>;
  getPatientById(id: string): Promise<Patient | null>;
  upsertPatient(input: { mobile: string; name: string; age: number }): Promise<Patient>;
  getDoctor(id: string): Promise<Doctor | null>;
  listDoctors(facilityId: string): Promise<Doctor[]>;
  updateDoctorStatus(id: string, status: DoctorStatus, estimatedReturn?: string | null): Promise<Doctor | null>;
  listTokens(facilityId: string, doctorId?: string): Promise<QueueToken[]>;
  listTokensForPatient(patientId: string): Promise<QueueToken[]>;
  getToken(id: string): Promise<QueueToken | null>;
  createToken(input: {
    patientId: string;
    patientName: string;
    facilityId: string;
    doctorId: string;
    slotTime?: string;
    isEmergency?: boolean;
    emergencyReason?: string | null;
  }): Promise<QueueToken>;
  updateTokenStatus(id: string, status: TokenStatus): Promise<QueueToken | null>;
  promoteEmergency(id: string, reason: string): Promise<QueueToken | null>;
  advanceQueue(facilityId: string, doctorId: string): Promise<{ changed: QueueToken[]; queue: QueueToken[] }>;
  saveOtp(record: OtpRecord): Promise<void>;
  getOtp(key: string): Promise<OtpRecord | null>;
  deleteOtp(key: string): Promise<void>;
  listConditions(patientId: string): Promise<HealthConditionRow[]>;
  listPrescriptions(patientId: string): Promise<PrescriptionRow[]>;
}
