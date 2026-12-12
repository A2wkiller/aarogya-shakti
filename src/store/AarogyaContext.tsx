import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { HealthRecord, PatientProfile, QueueState, Role, Token, TokenStatus } from '../types';
import { api, ApiError, type ApiToken } from '../lib/api';

interface AarogyaContextValue {
  role: Role;
  currentUser: string | null;
  staffName?: string;
  doctorId?: string;
  queue: QueueState;
  mockPatients: Record<string, PatientProfile>;
  demoCode: string | null;
  lastError: string | null;
  setRole: (role: Role) => void;
  requestPatientCode: (mobile: string) => Promise<string | null>;
  requestStaffCode: (facilityCode: string, staffId: string) => Promise<string | null>;
  loginPatient: (mobile: string, name: string, age: number | null, code: string) => Promise<void>;
  loginStaff: (facilityCode: string, staffId: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateTokenStatus: (tokenId: string, status: ApiToken['status']) => Promise<void>;
  advanceQueue: () => Promise<void>;
  updateDoctorStatus: (status: QueueState['doctorStatus'], returnTime?: string) => Promise<void>;
  flagEmergency: (tokenId: string, reason: string, pin: string) => Promise<boolean>;
  issueWalkInToken: (mobile: string, name: string, slotTime: string) => Promise<boolean>;
  bookToken: (doctorId: string) => Promise<boolean>;
  addPrescription: (patientId: string, prescription: HealthRecord) => void;
  loadPatientRecords: (patientId: string) => Promise<void>;
}

export const AarogyaContext = createContext<AarogyaContextValue | undefined>(undefined);

const DOCTOR_STATUS_TO_API: Record<string, string> = {
  'In OPD': 'in',
  Operation: 'away_operation',
  Emergency: 'away_emergency',
  Break: 'break',
  'End of Day': 'ended',
};

const toToken = (t: ApiToken): Token => ({
  id: t.id,
  tokenNumber: t.tokenNumber,
  patientId: t.patientId,
  patientName: t.patientName,
  doctorId: t.doctorId,
  slotTime: new Date(t.slotTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  status: t.status as TokenStatus,
  checkInStatus: t.checkedIn,
  isEmergency: t.isEmergency,
  emergencyReason: t.emergencyReason ?? undefined,
});

const blankProfile = (patientId: string, name: string): PatientProfile => ({
  id: patientId,
  mobile: '',
  name,
  age: null,
  bloodGroup: 'Unknown',
  conditions: [],
  allergies: [],
  lastVisit: 'Today',
  healthRecords: [],
  labReports: [],
});

const emptyQueue: QueueState = {
  tokens: [],
  doctorStatus: 'In OPD',
  operatorLogs: [],
  notificationsSent: [],
};

export const AarogyaProvider = ({ children }: { children: ReactNode }) => {
  const [role, setRole] = useState<Role>('NONE');
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [staffName, setStaffName] = useState<string | undefined>(undefined);
  const [doctorId, setDoctorId] = useState<string | undefined>(undefined);
  const [queue, setQueue] = useState<QueueState>(emptyQueue);
  const [mockPatients, setMockPatients] = useState<Record<string, PatientProfile>>({});
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const log = useCallback((entry: string) => {
    setQueue((prev) => ({
      ...prev,
      operatorLogs: [{ log: entry, time: new Date().toLocaleTimeString() }, ...prev.operatorLogs].slice(0, 50),
    }));
  }, []);

  const fail = useCallback((error: unknown, fallback: string) => {
    const message = error instanceof ApiError ? error.message : fallback;
    setLastError(message);
    log(message);
  }, [log]);

  const applyTokens = useCallback((tokens: ApiToken[]) => {
    setQueue((prev) => ({ ...prev, tokens: tokens.map(toToken) }));
    setMockPatients((prev) => {
      const next = { ...prev };
      for (const token of tokens) {
        if (!next[token.patientId]) next[token.patientId] = blankProfile(token.patientId, token.patientName);
      }
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      if (role === 'DOCTOR' || role === 'CLERK') {
        const { tokens } = await api.queue.list(doctorId);
        applyTokens(tokens);
      } else if (role === 'PATIENT') {
        const { tokens } = await api.myTokens();
        applyTokens(tokens);
      }
    } catch (error) {
      fail(error, 'Could not refresh the queue');
    }
  }, [role, doctorId, applyTokens, fail]);

  useEffect(() => {
    if (role === 'NONE') return;
    void refresh();
    const timer = setInterval(() => void refresh(), 15000);
    return () => clearInterval(timer);
  }, [role, refresh]);

  const requestPatientCode = useCallback(async (mobile: string) => {
    setLastError(null);
    try {
      const result = await api.requestPatientCode(mobile);
      setDemoCode(result.demoCode ?? null);
      return result.demoCode ?? null;
    } catch (error) {
      fail(error, 'Could not send a code');
      return null;
    }
  }, [fail]);

  const requestStaffCode = useCallback(async (facilityCode: string, staffId: string) => {
    setLastError(null);
    try {
      const result = await api.requestStaffCode(facilityCode, staffId);
      setDemoCode(result.demoCode ?? null);
      return result.demoCode ?? null;
    } catch (error) {
      fail(error, 'Could not send a code');
      return null;
    }
  }, [fail]);

  const loginPatient = useCallback(async (mobile: string, name: string, age: number | null, code: string) => {
    setLastError(null);
    try {
      const { user } = await api.verifyPatientCode({ mobile, code, name, age: age ?? undefined });
      setCurrentUser(user.id);
      setRole('PATIENT');
      setMockPatients((prev) => ({
        ...prev,
        [user.id]: { ...blankProfile(user.id, user.name), mobile: user.mobile, age: user.age },
      }));
      setDemoCode(null);
      log(`Patient ${user.name} signed in`);
    } catch (error) {
      fail(error, 'Sign in failed');
      throw error;
    }
  }, [fail, log]);

  const loginStaff = useCallback(async (facilityCode: string, staffId: string, code: string) => {
    setLastError(null);
    try {
      const { staff } = await api.staffLogin({ facilityCode, staffId, code });
      let scopedDoctorId = staff.doctorId;
      if (staff.role === 'CLERK') {
        const { doctors } = await api.doctors.list();
        scopedDoctorId = doctors[0]?.id;
      }
      setCurrentUser(staff.staffId);
      setStaffName(staff.name);
      setDoctorId(scopedDoctorId);
      setRole(staff.role);
      setDemoCode(null);
      log(`${staff.role} ${staff.staffId} signed in`);
    } catch (error) {
      fail(error, 'Sign in failed');
      throw error;
    }
  }, [fail, log]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* the local session is cleared even if the call fails */
    }
    setRole('NONE');
    setCurrentUser(null);
    setStaffName(undefined);
    setDoctorId(undefined);
    setQueue(emptyQueue);
    setDemoCode(null);
  }, []);

  const updateTokenStatus = useCallback(async (tokenId: string, status: ApiToken['status']) => {
    setLastError(null);
    try {
      await api.queue.setStatus(tokenId, status);
      log(`Token ${tokenId} set to ${status}`);
      await refresh();
    } catch (error) {
      fail(error, 'Could not update that token');
    }
  }, [refresh, fail, log]);

  const advanceQueue = useCallback(async () => {
    if (!doctorId) {
      setLastError('No doctor selected');
      return;
    }
    setLastError(null);
    try {
      const { queue: tokens } = await api.queue.advance(doctorId);
      applyTokens(tokens);
      log('Queue advanced');
    } catch (error) {
      fail(error, 'Could not advance the queue');
    }
  }, [doctorId, applyTokens, fail, log]);

  const updateDoctorStatus = useCallback(async (status: QueueState['doctorStatus'], returnTime?: string) => {
    if (!doctorId) {
      setLastError('No doctor selected');
      return;
    }
    setLastError(null);
    try {
      await api.doctor.setStatus(doctorId, DOCTOR_STATUS_TO_API[status] ?? 'in', returnTime ?? null);
      setQueue((prev) => ({ ...prev, doctorStatus: status, emergencyReturnTime: returnTime }));
      log(`Doctor status set to ${status}`);
    } catch (error) {
      fail(error, 'Could not update doctor status');
    }
  }, [doctorId, fail, log]);

  const flagEmergency = useCallback(async (tokenId: string, reason: string, pin: string) => {
    setLastError(null);
    try {
      await api.queue.emergency(tokenId, pin, reason);
      log(`EMERGENCY: token ${tokenId} promoted (${reason})`);
      await refresh();
      return true;
    } catch (error) {
      fail(error, 'Emergency override was refused');
      return false;
    }
  }, [refresh, fail, log]);

  const issueWalkInToken = useCallback(async (mobile: string, name: string, _slotTime: string) => {
    if (!doctorId) {
      setLastError('No doctor selected');
      return false;
    }
    setLastError(null);
    try {
      await api.queue.walkIn({ patientName: name, doctorId, mobile: mobile || undefined });
      log(`Walk-in registered for ${name}`);
      await refresh();
      return true;
    } catch (error) {
      fail(error, 'Could not register the walk-in');
      return false;
    }
  }, [doctorId, refresh, fail, log]);

  const bookToken = useCallback(async (targetDoctorId: string) => {
    setLastError(null);
    try {
      await api.book(targetDoctorId);
      log('Slot booked');
      await refresh();
      return true;
    } catch (error) {
      fail(error, 'Could not book that slot');
      return false;
    }
  }, [refresh, fail, log]);

  const addPrescription = useCallback((patientId: string, prescription: HealthRecord) => {
    setMockPatients((prev) => {
      const patient = prev[patientId];
      if (!patient) return prev;
      return { ...prev, [patientId]: { ...patient, healthRecords: [prescription, ...patient.healthRecords] } };
    });
    log('Prescription shown on this screen only, not saved to the server yet');
  }, [log]);

  const loadPatientRecords = useCallback(async (patientId: string) => {
    try {
      const records = await api.patientRecords(patientId);
      setMockPatients((prev) => {
        const existing = prev[patientId]
          ?? (records.patient ? blankProfile(patientId, records.patient.name) : null);
        if (!existing) return prev;
        return {
          ...prev,
          [patientId]: {
            ...existing,
            mobile: records.patient?.mobile ?? existing.mobile,
            age: records.patient?.age ?? existing.age,
            conditions: records.conditions.map((c) => c.label),
            allergies: records.patient?.allergies ?? existing.allergies,
            healthRecords: records.prescriptions.map((p: any) => ({
              date: new Date(p.issuedAt).toLocaleDateString(),
              doctor: p.doctorName,
              diagnosis: (p.items ?? []).map((i: any) => i.drug).join(', '),
              rxLines: p.items ?? [],
              pdfAvailable: false,
            })),
          },
        };
      });
    } catch {
      /* a patient with no history is not an error worth interrupting the doctor for */
    }
  }, []);

  return (
    <AarogyaContext.Provider
      value={{
        role, currentUser, staffName, doctorId, queue, mockPatients, demoCode, lastError,
        setRole, requestPatientCode, requestStaffCode, loginPatient, loginStaff, logout,
        refresh, updateTokenStatus, advanceQueue, updateDoctorStatus, flagEmergency,
        issueWalkInToken, bookToken, addPrescription, loadPatientRecords,
      }}
    >
      {children}
    </AarogyaContext.Provider>
  );
};

export const useAarogya = () => {
  const ctx = useContext(AarogyaContext);
  if (!ctx) throw new Error('useAarogya must be used inside AarogyaProvider');
  return ctx;
};
