export const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export const getAuthHeader = (): Record<string, string> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('zyrlo_token') : null;
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const url = `${API_URL}${endpoint}`;
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
        ...getAuthHeader(),
    };

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
};

export const auth = {
    verifyOtp: (data: { mobile: string, otp: string, name?: string, age?: number }) => 
        apiFetch('/auth/otp/verify', { method: 'POST', body: JSON.stringify(data) }),
    
    loginStaff: (data: { hospitalCode: string, staffId: string, otp: string }) =>
        apiFetch('/auth/staff/login', { method: 'POST', body: JSON.stringify(data) }),
};

export const queueService = {
    getTokens: (facilityId: string, doctorId?: string) =>
        apiFetch(`/queue/tokens?facilityId=${facilityId}${doctorId ? `&doctorId=${doctorId}` : ''}`),
    
    issueToken: (data: { patientId: string, patientName: string, facilityId: string, doctorId: string, isEmergency?: boolean, reason?: string }) =>
        apiFetch('/queue/tokens', { method: 'POST', body: JSON.stringify(data) }),
    
    updateDoctorStatus: (data: { doctorId: string, facilityId: string, status: string, returnTimeStr?: string }) =>
        apiFetch('/queue/doctor-status', { method: 'PUT', body: JSON.stringify(data) }),
};
