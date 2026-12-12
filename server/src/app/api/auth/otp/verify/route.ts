import { PATIENT_SESSION_SECONDS } from '../../../../../lib/config';
import { signToken } from '../../../../../lib/auth';
import { badRequest, json, readJson, sessionCookie } from '../../../../../lib/http';
import { otpKey, verifyOtp } from '../../../../../lib/otp';
import { getStore } from '../../../../../lib/store';

interface Body {
  mobile?: string;
  code?: string;
  name?: string;
  age?: number;
}

const FAILURES: Record<string, { status: number; error: string }> = {
  missing: { status: 400, error: 'Request a code first' },
  expired: { status: 400, error: 'That code has expired, request a new one' },
  locked: { status: 429, error: 'Too many wrong attempts, request a new code' },
  mismatch: { status: 400, error: 'That code is not correct' },
};

export async function POST(request: Request) {
  const body = await readJson<Body>(request);
  if (!body?.mobile || !body.code) return badRequest('mobile and code are required');
  const mobile = body.mobile.replace(/\D/g, '');
  if (mobile.length !== 10) return badRequest('Enter a 10-digit mobile number');

  const store = getStore();
  const result = await verifyOtp(store, otpKey('patient', mobile), body.code.trim());
  if (result !== 'ok') {
    const failure = FAILURES[result];
    return json({ error: failure.error }, failure.status);
  }

  const patient = await store.upsertPatient({
    mobile,
    name: body.name?.trim() || 'Patient',
    age: Number.isFinite(body.age) ? Number(body.age) : 0,
  });

  const token = await signToken({ userId: patient.id, role: 'PATIENT', name: patient.name }, 'PATIENT');

  const response = json({
    ok: true,
    user: { id: patient.id, mobile: patient.mobile, name: patient.name, age: patient.age },
  });
  response.headers.append('Set-Cookie', sessionCookie(token, PATIENT_SESSION_SECONDS));
  return response;
}
