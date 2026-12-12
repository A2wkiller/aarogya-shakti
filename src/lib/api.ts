export interface ApiToken {
  id: string;
  tokenNumber: number;
  patientId: string;
  patientName: string;
  facilityId: string;
  doctorId: string;
  slotTime: string;
  status: 'waiting' | 'called' | 'inside' | 'done' | 'skipped';
  isEmergency: boolean;
  emergencyReason?: string | null;
  checkedIn: boolean;
  priority: number;
}

export interface ApiPatient {
  id: string;
  mobile: string;
  name: string;
  age: number;
  bloodGroup?: string;
  conditions: string[];
  allergies: string[];
}

export interface ApiSession {
  userId: string;
  role: 'PATIENT' | 'DOCTOR' | 'CLERK';
  facilityId?: string;
  name?: string;
  doctorId?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new ApiError(payload.error ?? `Request failed (${response.status})`, response.status);
  }
  return payload as T;
}

export const api = {
  health: () => request<{ status: string; store: string; demoMode: boolean }>('/health'),

  requestPatientCode: (mobile: string) =>
    request<{ demoCode?: string }>('/auth/otp/request', { method: 'POST', body: JSON.stringify({ mobile }) }),

  requestStaffCode: (facilityCode: string, staffId: string) =>
    request<{ demoCode?: string; staffName?: string; role?: string }>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ facilityCode, staffId }),
    }),

  verifyPatientCode: (input: { mobile: string; code: string; name?: string; age?: number }) =>
    request<{ user: ApiPatient }>('/auth/otp/verify', { method: 'POST', body: JSON.stringify(input) }),

  staffLogin: (input: { facilityCode: string; staffId: string; code: string }) =>
    request<{ staff: { staffId: string; name: string; role: 'DOCTOR' | 'CLERK'; facilityId: string; doctorId?: string } }>(
      '/auth/staff/login',
      { method: 'POST', body: JSON.stringify(input) },
    ),

  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ session: ApiSession; profile: ApiPatient | null }>('/auth/me'),

  queue: {
    list: (doctorId?: string) =>
      request<{ tokens: ApiToken[] }>(`/queue/tokens${doctorId ? `?doctorId=${encodeURIComponent(doctorId)}` : ''}`),
    advance: (doctorId: string) =>
      request<{ queue: ApiToken[] }>('/queue/advance', { method: 'PATCH', body: JSON.stringify({ doctorId }) }),
    setStatus: (id: string, status: ApiToken['status']) =>
      request<{ token: ApiToken }>(`/queue/tokens/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    emergency: (id: string, pin: string, reason: string) =>
      request<{ token: ApiToken }>(`/queue/tokens/${id}/emergency`, {
        method: 'POST',
        body: JSON.stringify({ pin, reason }),
      }),
    walkIn: (input: { patientName: string; doctorId: string; mobile?: string }) =>
      request<{ token: ApiToken }>('/queue/tokens', { method: 'POST', body: JSON.stringify(input) }),
  },

  doctors: {
    list: () => request<{ doctors: { id: string; name: string; department: string; cabin?: string; status: string; facilityId: string }[] }>('/doctors'),
  },

  doctor: {
    setStatus: (id: string, status: string, estimatedReturn?: string | null) =>
      request<{ doctor: { id: string; status: string } }>(`/doctors/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, estimatedReturn }),
      }),
  },

  book: (doctorId: string, slotTime?: string) =>
    request<{ token: ApiToken }>('/tokens/book', { method: 'POST', body: JSON.stringify({ doctorId, slotTime }) }),

  myTokens: () => request<{ tokens: ApiToken[] }>('/tokens/book'),

  myRecords: () =>
    request<{ patient: ApiPatient | null; conditions: { id: string; label: string; notedAt: string }[]; prescriptions: any[] }>(
      '/patients/me/records',
    ),

  patientRecords: (patientId: string) =>
    request<{ patient: ApiPatient | null; conditions: { id: string; label: string; notedAt: string }[]; prescriptions: any[] }>(
      `/patients/${patientId}/records`,
    ),
};
