import { signToken, type Role } from '../src/lib/auth';
import { resetMemoryStore } from '../src/lib/store';
import { SESSION_COOKIE } from '../src/lib/config';

export function resetAll(): void {
  resetMemoryStore();
  process.env.AAROGYA_STORE = 'memory';
  process.env.AAROGYA_DEMO_MODE = 'true';
}

export async function cookieFor(role: Role, overrides: Partial<Record<string, string>> = {}): Promise<string> {
  const base = {
    PATIENT: { userId: 'pat-1', role: 'PATIENT' as Role, name: 'Rajesh Kumar' },
    CLERK: { userId: 'stf-3', role: 'CLERK' as Role, facilityId: 'fac-demo', name: 'Operator 3' },
    DOCTOR: { userId: 'stf-1', role: 'DOCTOR' as Role, facilityId: 'fac-demo', name: 'Dr. R. Sharma', doctorId: 'doc-sharma' },
  }[role];
  const payload = { ...base, ...overrides } as { userId: string; role: Role; facilityId?: string; name?: string; doctorId?: string };
  const token = await signToken(payload, role);
  return `${SESSION_COOKIE}=${token}`;
}

export function jsonRequest(body: unknown, cookie?: string, method = 'POST'): Request {
  return new Request('http://localhost/api', {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}

export function getRequest(url = 'http://localhost/api', cookie?: string): Request {
  return new Request(url, { method: 'GET', headers: cookie ? { cookie } : {} });
}

export function params(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

export function setCookieOf(response: Response): string | null {
  const raw = response.headers.get('set-cookie');
  if (!raw) return null;
  return raw.split(';')[0];
}
