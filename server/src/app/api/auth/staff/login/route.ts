import { STAFF_SESSION_SECONDS } from '../../../../../lib/config';
import { signToken } from '../../../../../lib/auth';
import { badRequest, json, readJson, sessionCookie } from '../../../../../lib/http';
import { otpKey, verifyOtp } from '../../../../../lib/otp';
import { getStore } from '../../../../../lib/store';

interface Body {
  facilityCode?: string;
  staffId?: string;
  code?: string;
}

const FAILURES: Record<string, { status: number; error: string }> = {
  missing: { status: 400, error: 'Request a code first' },
  expired: { status: 400, error: 'That code has expired, request a new one' },
  locked: { status: 429, error: 'Too many wrong attempts, request a new code' },
  mismatch: { status: 400, error: 'That code is not correct' },
};

export async function POST(request: Request) {
  const body = await readJson<Body>(request);
  if (!body?.facilityCode || !body.staffId || !body.code) {
    return badRequest('facilityCode, staffId and code are required');
  }

  const store = getStore();
  const facility = await store.getFacilityByCode(body.facilityCode);
  if (!facility) return json({ error: 'Hospital code not found' }, 404);
  const staff = await store.getStaff(facility.id, body.staffId);
  if (!staff) return json({ error: 'Staff ID not found at this hospital' }, 404);

  const result = await verifyOtp(store, otpKey('staff', `${facility.id}:${staff.staffId}`), body.code.trim());
  if (result !== 'ok') {
    const failure = FAILURES[result];
    return json({ error: failure.error }, failure.status);
  }

  const token = await signToken(
    { userId: staff.id, role: staff.role, facilityId: facility.id, name: staff.name, doctorId: staff.doctorId },
    staff.role,
  );

  const response = json({
    ok: true,
    staff: { staffId: staff.staffId, name: staff.name, role: staff.role, facilityId: facility.id, doctorId: staff.doctorId },
  });
  response.headers.append('Set-Cookie', sessionCookie(token, STAFF_SESSION_SECONDS));
  return response;
}
