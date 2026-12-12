import { z } from 'zod';

export enum TokenStatus {
  WAITING = 'waiting',
  CALLED = 'called',
  INSIDE = 'inside',
  DONE = 'done',
  SKIPPED = 'skipped',
  EMERGENCY = 'emergency'
}

export enum DoctorStatus {
  IN = 'in',
  AWAY_OPERATION = 'away_operation',
  AWAY_EMERGENCY = 'away_emergency',
  BREAK = 'break',
  ENDED = 'ended'
}

export enum AwayReason {
  OPERATION = 'operation',
  EMERGENCY = 'emergency',
  LUNCH_BREAK = 'lunch_break',
  SHORT_BREAK = 'short_break',
  END_OF_DAY = 'end_of_day'
}

export enum EmergencyReason {
  CARDIAC = 'cardiac',
  RESPIRATORY = 'respiratory',
  TRAUMA = 'trauma',
  NEUROLOGICAL = 'neurological',
  OBSTETRIC = 'obstetric',
  OTHER = 'other'
}

// --- Interfaces ---

export interface Facility {
  id: string; // UUID
  code: string;
  name: string;
  city: string;
  state: string;
  phone: string;
  address: string;
  pincode: string;
  isActive: boolean;
  createdAt: string;
}

export interface Doctor {
  id: string; // UUID
  staffId: string;
  facilityId: string;
  name: string;
  department: string;
  cabin: string;
  mobile: string;
  mobileRegisteredBy: string;
  specialization: string;
  avgConsultMins: number;
  status: DoctorStatus;
  awayReason?: AwayReason;
  estimatedReturn?: string;
  checkedInAt?: string;
  createdAt: string;
}

export interface Staff {
  id: string; // UUID
  staffId: string;
  facilityId: string;
  name: string;
  role: 'clerk' | 'admin' | 'nurse';
  mobile: string;
  isActive: boolean;
  createdAt: string;
}

export interface Patient {
  id: string; // UUID
  mobile: string;
  name: string;
  age: number;
  bloodGroup?: string;
  abhaId?: string;
  createdAt: string;
  lastVisit?: string;
}

export interface Token {
  id: string; // UUID
  tokenNumber: number;
  patientId: string;
  doctorId: string;
  facilityId: string;
  status: TokenStatus;
  slotTime: string;
  bookedAt: string;
  checkedIn: boolean;
  isEmergency: boolean;
  emergencyReason?: EmergencyReason;
  noShow: boolean;
  feePaid: number;
  paymentId?: string;
  razorpayOrderId?: string;
  aiPredictedWait?: number;
  aiEta?: string;
  aiNoshowProbability?: number;
  createdAt: string;
}

export interface AuditLog {
  id: string; // UUID
  facilityId: string;
  timestamp: string;
  action: string;
  staffId: string;
  patientMobileHash?: string;
  tokenId?: string;
  details: string;
  ipAddress?: string;
  prevHash?: string;
  currentHash?: string;
}

export interface QueueMetric {
  id: string; // UUID
  doctorId: string;
  date: string;
  hourOfDay: number;
  avgConsultMins: number;
  totalPatients: number;
  noShowCount: number;
  disruptionCount: number;
  actualVsPredictedDiff: number;
  createdAt: string;
}

export interface Drug {
  name: string;
  dose: string;
  duration: string;
  frequency: string;
  notes?: string;
}

export interface Prescription {
  id: string; // UUID
  patientId: string;
  doctorId: string;
  tokenId?: string;
  diagnosis: string;
  drugs: Drug[];
  notes?: string;
  pdfUrl?: string;
  whatsappDelivered: boolean;
  createdAt: string;
}

export interface HealthCondition {
  id: string; // UUID
  patientId: string;
  conditionName: string;
  diagnosedAt?: string;
  isActive: boolean;
  notes?: string;
}

export interface LabReport {
  id: string; // UUID
  patientId: string;
  doctorId?: string;
  testName: string;
  resultDate: string;
  rawImageUrl?: string;
  extractedValues?: Record<string, any>;
  createdAt: string;
}

export interface Notification {
  id: string; // UUID
  patientId?: string;
  tokenId?: string;
  channel: 'sms' | 'whatsapp' | 'push';
  message: string;
  sentAt: string;
  delivered: boolean;
  type: string;
}

// --- Zod Validation Schemas for APIs ---

export const PatientOnboardSchema = z.object({
  mobile: z.string().regex(/^\d{10}$/, "Invalid 10-digit mobile number"),
  name: z.string().min(2, "Name must be at least 2 char"),
  age: z.number().int().min(0).max(120),
  bloodGroup: z.string().optional(),
  abhaId: z.string().optional()
});

export const TokenBookSchema = z.object({
  patientId: z.string().uuid("Invalid Patient ID"),
  doctorId: z.string().uuid("Invalid Doctor ID"),
  facilityId: z.string().uuid("Invalid Facility ID"),
  slotTime: z.string().datetime()
});

export const UpdateTokenStatusSchema = z.object({
  tokenId: z.string().uuid(),
  status: z.nativeEnum(TokenStatus)
});

export const FlagEmergencySchema = z.object({
  tokenId: z.string().uuid(),
  reason: z.nativeEnum(EmergencyReason),
  operatorPin: z.string().min(4).max(4) // Requires strong backend auth
});

export const WritePrescriptionSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid(),
  tokenId: z.string().uuid().optional(),
  diagnosis: z.string().min(2),
  drugs: z.array(z.object({
    name: z.string().min(1),
    dose: z.string().min(1),
    duration: z.string().min(1),
    frequency: z.string().min(1),
    notes: z.string().optional()
  })),
  notes: z.string().optional()
});

export const UpdateDoctorStatusSchema = z.object({
  doctorId: z.string().uuid(),
  status: z.nativeEnum(DoctorStatus),
  awayReason: z.nativeEnum(AwayReason).optional(),
  estimatedReturn: z.string().datetime().optional()
});
