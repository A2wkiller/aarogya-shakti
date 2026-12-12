import type {
  Doctor, DoctorStatus, Facility, HealthConditionRow, OtpRecord, Patient, PrescriptionRow,
  QueueToken, Staff, Store, TokenStatus,
} from './types';

const FACILITY: Facility = { id: 'fac-demo', code: 'HOSP-001', name: 'Aarogya Shakti Demo Hospital' };

const DOCTORS: Doctor[] = [
  { id: 'doc-sharma', facilityId: FACILITY.id, staffId: 'DOC-0042', name: 'Dr. R. Sharma', department: 'OPD General', cabin: 'Cabin 3', status: 'in' },
  { id: 'doc-iyer', facilityId: FACILITY.id, staffId: 'DOC-0051', name: 'Dr. M. Iyer', department: 'OPD Medicine', cabin: 'Cabin 5', status: 'in' },
];

const STAFF: Staff[] = [
  { id: 'stf-1', facilityId: FACILITY.id, staffId: 'DOC-0042', name: 'Dr. R. Sharma', role: 'DOCTOR', doctorId: 'doc-sharma' },
  { id: 'stf-2', facilityId: FACILITY.id, staffId: 'DOC-0051', name: 'Dr. M. Iyer', role: 'DOCTOR', doctorId: 'doc-iyer' },
  { id: 'stf-3', facilityId: FACILITY.id, staffId: 'OPR-0003', name: 'Operator 3', role: 'CLERK' },
];

const PATIENTS: Patient[] = [
  { id: 'pat-1', mobile: '9876543210', name: 'Rajesh Kumar', age: 45, bloodGroup: 'O+', conditions: ['Diabetes', 'Hypertension'], allergies: ['Penicillin'] },
  { id: 'pat-2', mobile: '9876543211', name: 'Sunita Sharma', age: 62, bloodGroup: 'A+', conditions: ['Thyroid'], allergies: [] },
  { id: 'pat-3', mobile: '9876543212', name: 'Amit Singh', age: 29, bloodGroup: 'B-', conditions: [], allergies: ['Sulfa'] },
];

interface MemoryState {
  facility: Facility;
  doctors: Doctor[];
  staff: Staff[];
  patients: Patient[];
  tokens: QueueToken[];
  otps: Map<string, OtpRecord>;
  conditions: Record<string, HealthConditionRow[]>;
  prescriptions: Record<string, PrescriptionRow[]>;
  seq: number;
}

function freshState(): MemoryState {
  const now = Date.now();
  const tokens: QueueToken[] = [
    { id: 'tok-1', tokenNumber: 1, patientId: 'pat-1', patientName: 'Rajesh Kumar', facilityId: FACILITY.id, doctorId: 'doc-sharma', slotTime: new Date(now).toISOString(), status: 'inside', isEmergency: false, checkedIn: true, priority: 0, createdAt: new Date(now - 3600e3).toISOString() },
    { id: 'tok-2', tokenNumber: 2, patientId: 'pat-2', patientName: 'Sunita Sharma', facilityId: FACILITY.id, doctorId: 'doc-sharma', slotTime: new Date(now).toISOString(), status: 'waiting', isEmergency: false, checkedIn: true, priority: 0, createdAt: new Date(now - 3000e3).toISOString() },
    { id: 'tok-3', tokenNumber: 3, patientId: 'pat-3', patientName: 'Amit Singh', facilityId: FACILITY.id, doctorId: 'doc-sharma', slotTime: new Date(now).toISOString(), status: 'waiting', isEmergency: false, checkedIn: true, priority: 0, createdAt: new Date(now - 2400e3).toISOString() },
  ];
  return {
    facility: { ...FACILITY },
    doctors: DOCTORS.map((d) => ({ ...d })),
    staff: STAFF.map((s) => ({ ...s })),
    patients: PATIENTS.map((p) => ({ ...p })),
    tokens,
    otps: new Map(),
    conditions: {
      'pat-1': [{ id: 'cond-1', label: 'Type 2 Diabetes', notedAt: new Date(now - 90 * 864e5).toISOString() }],
      'pat-2': [{ id: 'cond-2', label: 'Hypothyroidism', notedAt: new Date(now - 200 * 864e5).toISOString() }],
      'pat-3': [],
    },
    prescriptions: {
      'pat-1': [{ id: 'rx-1', issuedAt: new Date(now - 30 * 864e5).toISOString(), doctorName: 'Dr. R. Sharma', items: [{ drug: 'Metformin 500mg', dose: '1-0-1', duration: '30 days' }] }],
      'pat-2': [],
      'pat-3': [],
    },
    seq: 100,
  };
}

let state: MemoryState = freshState();

export function resetMemoryStore(): void {
  state = freshState();
}

function sortQueue(tokens: QueueToken[]): QueueToken[] {
  return [...tokens].sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    if (a.tokenNumber !== b.tokenNumber) return a.tokenNumber - b.tokenNumber;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function active(t: QueueToken): boolean {
  return t.status !== 'done' && t.status !== 'skipped';
}

function nextTokenNumber(facilityId: string, doctorId: string): number {
  const used = state.tokens
    .filter((t) => t.facilityId === facilityId && t.doctorId === doctorId)
    .map((t) => t.tokenNumber);
  return used.length === 0 ? 1 : Math.max(...used) + 1;
}

export const memoryStore: Store = {
  kind: 'memory',

  async getFacilityByCode(code) {
    return state.facility.code.toLowerCase() === code.trim().toLowerCase() ? { ...state.facility } : null;
  },
  async listFacilities() {
    return [{ ...state.facility }];
  },
  async getStaff(facilityId, staffId) {
    const found = state.staff.find(
      (s) => s.facilityId === facilityId && s.staffId.toLowerCase() === staffId.trim().toLowerCase(),
    );
    return found ? { ...found } : null;
  },
  async getPatientByMobile(mobile) {
    const found = state.patients.find((p) => p.mobile === mobile);
    return found ? { ...found } : null;
  },
  async getPatientById(id) {
    const found = state.patients.find((p) => p.id === id);
    return found ? { ...found } : null;
  },
  async upsertPatient({ mobile, name, age }) {
    const existing = state.patients.find((p) => p.mobile === mobile);
    if (existing) {
      existing.name = name || existing.name;
      existing.age = Number.isFinite(age) ? age : existing.age;
      return { ...existing };
    }
    const created: Patient = {
      id: `pat-${++state.seq}`,
      mobile,
      name,
      age: Number.isFinite(age) ? age : 0,
      conditions: [],
      allergies: [],
    };
    state.patients.push(created);
    state.conditions[created.id] = [];
    state.prescriptions[created.id] = [];
    return { ...created };
  },
  async getDoctor(id) {
    const found = state.doctors.find((d) => d.id === id);
    return found ? { ...found } : null;
  },
  async listDoctors(facilityId) {
    return state.doctors.filter((d) => d.facilityId === facilityId).map((d) => ({ ...d }));
  },
  async updateDoctorStatus(id, status: DoctorStatus, estimatedReturn) {
    const doctor = state.doctors.find((d) => d.id === id);
    if (!doctor) return null;
    doctor.status = status;
    doctor.awayReason = status === 'in' ? null : status;
    doctor.estimatedReturn = estimatedReturn ?? null;
    return { ...doctor };
  },
  async listTokens(facilityId, doctorId) {
    return sortQueue(
      state.tokens.filter((t) => t.facilityId === facilityId && (!doctorId || t.doctorId === doctorId) && active(t)),
    ).map((t) => ({ ...t }));
  },
  async listTokensForPatient(patientId) {
    return sortQueue(state.tokens.filter((t) => t.patientId === patientId)).map((t) => ({ ...t }));
  },
  async getToken(id) {
    const found = state.tokens.find((t) => t.id === id);
    return found ? { ...found } : null;
  },
  async createToken({ patientId, patientName, facilityId, doctorId, slotTime, isEmergency, emergencyReason }) {
    const token: QueueToken = {
      id: `tok-${++state.seq}`,
      tokenNumber: nextTokenNumber(facilityId, doctorId),
      patientId,
      patientName,
      facilityId,
      doctorId,
      slotTime: slotTime ?? new Date().toISOString(),
      status: 'waiting',
      isEmergency: Boolean(isEmergency),
      emergencyReason: emergencyReason ?? null,
      checkedIn: false,
      priority: isEmergency ? 1 : 0,
      createdAt: new Date().toISOString(),
    };
    state.tokens.push(token);
    return { ...token };
  },
  async updateTokenStatus(id, status: TokenStatus) {
    const token = state.tokens.find((t) => t.id === id);
    if (!token) return null;
    token.status = status;
    return { ...token };
  },
  async promoteEmergency(id, reason) {
    const token = state.tokens.find((t) => t.id === id);
    if (!token) return null;
    token.isEmergency = true;
    token.emergencyReason = reason;
    token.priority = 1;
    token.status = 'waiting';
    return { ...token };
  },
  async advanceQueue(facilityId, doctorId) {
    const changed: QueueToken[] = [];
    const queue = sortQueue(state.tokens.filter((t) => t.facilityId === facilityId && t.doctorId === doctorId && active(t)));
    const inside = queue.find((t) => t.status === 'inside');
    const called = queue.find((t) => t.status === 'called');
    const nextWaiting = queue.find((t) => t.status === 'waiting');
    if (inside) { inside.status = 'done'; changed.push({ ...inside }); }
    if (called) { called.status = 'inside'; changed.push({ ...called }); }
    else if (nextWaiting) { nextWaiting.status = 'called'; changed.push({ ...nextWaiting }); }
    return {
      changed,
      queue: sortQueue(state.tokens.filter((t) => t.facilityId === facilityId && t.doctorId === doctorId && active(t))).map((t) => ({ ...t })),
    };
  },
  async saveOtp(record) {
    state.otps.set(record.key, { ...record });
  },
  async getOtp(key) {
    const found = state.otps.get(key);
    return found ? { ...found } : null;
  },
  async deleteOtp(key) {
    state.otps.delete(key);
  },
  async listConditions(patientId) {
    return (state.conditions[patientId] ?? []).map((c) => ({ ...c }));
  },
  async listPrescriptions(patientId) {
    return (state.prescriptions[patientId] ?? []).map((p) => ({ ...p }));
  },
};
