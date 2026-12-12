import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret, PATIENT_SESSION_SECONDS, STAFF_SESSION_SECONDS } from './config';

export type Role = 'PATIENT' | 'DOCTOR' | 'CLERK';

export interface SessionPayload {
  userId: string;
  role: Role;
  facilityId?: string;
  name?: string;
  doctorId?: string;
}

const ISSUER = 'aarogya-shakti';

function key(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

export async function signToken(payload: SessionPayload, role: Role): Promise<string> {
  const ttl = role === 'PATIENT' ? PATIENT_SESSION_SECONDS : STAFF_SESSION_SECONDS;
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttl)
    .sign(key());
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { issuer: ISSUER, algorithms: ['HS256'] });
    if (typeof payload.userId !== 'string' || typeof payload.role !== 'string') return null;
    return {
      userId: payload.userId,
      role: payload.role as Role,
      facilityId: typeof payload.facilityId === 'string' ? payload.facilityId : undefined,
      name: typeof payload.name === 'string' ? payload.name : undefined,
      doctorId: typeof payload.doctorId === 'string' ? payload.doctorId : undefined,
    };
  } catch {
    return null;
  }
}
