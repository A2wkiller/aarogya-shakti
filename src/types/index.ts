export type Role = 'PATIENT' | 'DOCTOR' | 'CLERK' | 'NONE';

export interface PrescriptionItem {
  drug: string;
  dose: string;
  duration: string;
}

export interface HealthRecord {
  date: string;
  doctor: string;
  diagnosis: string;
  rxLines: PrescriptionItem[];
  pdfAvailable: boolean;
}

export interface LabReport {
  date: string;
  testName: string;
  resultSummary: string;
  pdfAvailable: boolean;
}

export interface PatientProfile {
  id: string; // internal UUID or mobile
  mobile: string;
  name: string;
  age: number | null;
  bloodGroup: string;
  conditions: string[];
  allergies: string[];
  lastVisit: string;
  healthRecords: HealthRecord[];
  labReports: LabReport[];
}

export type TokenStatus = 'waiting' | 'called' | 'inside' | 'done' | 'skipped' | 'emergency';

export interface Token {
  id: string;
  tokenNumber: number;
  patientId: string;
  patientName: string;
  doctorId: string;
  slotTime: string;
  status: TokenStatus;
  checkInStatus: boolean;
  isEmergency: boolean;
  emergencyReason?: string;
}

// Queue State represents the global queue 
export interface QueueState {
  tokens: Token[];
  doctorStatus: 'In OPD' | 'Operation' | 'Emergency' | 'Break' | 'End of Day';
  emergencyReturnTime?: string;
  operatorLogs: { log: string; time: string; }[];
  notificationsSent: string[];
}

// Global UI / Auth context
export interface AarogyaContextState {
  role: Role;
  currentUser: string | null; // e.g Mobile number for patient, DOC-xxxx for doctor
  staffName?: string;
  // All Shared Queue Data
  queue: QueueState;
  mockPatients: Record<string, PatientProfile>;
  // Mutators
  setRole: (role: Role) => void;
  loginPatient: (mobile: string, name: string, age: number | null) => void;
  loginStaff: (hospitalCode: string, staffId: string, otp?: string) => void;
  logout: () => void;
  
  // Actions
  updateTokenStatus: (tokenId: string, status: TokenStatus) => void;
  updateDoctorStatus: (status: QueueState['doctorStatus'], returnTime?: string) => void;
  flagEmergency: (tokenId: string, reason: string, operatorPin: string) => Promise<boolean>;
  issueWalkInToken: (mobile: string, name: string, slotTime: string) => Promise<void>;
  addPrescription: (patientId: string, prescription: HealthRecord) => void;
}
