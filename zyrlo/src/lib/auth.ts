import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'zyrlo-dev-secret-12345';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface JWTPayload {
  userId: string;
  role: 'PATIENT' | 'DOCTOR' | 'CLERK';
  facilityId?: string;
  name?: string;
}

export const signToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });
};

export const verifyToken = (token: string): JWTPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (err) {
    return null;
  }
};
