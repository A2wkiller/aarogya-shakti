import { DEMO_MODE } from '../../../../../lib/config';
import { badRequest, json, readJson } from '../../../../../lib/http';
import { issueOtp, otpKey } from '../../../../../lib/otp';
import { getStore } from '../../../../../lib/store';

interface Body {
  mobile?: string;
  facilityCode?: string;
  staffId?: string;
}

/**
 * Sends a one-time code. Two audiences share this endpoint:
 *  - patient: { mobile }
 *  - staff:   { facilityCode, staffId }
 *
 * In demo mode the code is returned in the response so the app can be used
 * without an SMS provider. With AAROGYA_DEMO_MODE=false there is no provider
 * wired up yet and the endpoint says so instead of pretending to send.
 */
export async function POST(request: Request) {
  const body = await readJson<Body>(request);
  if (!body) return badRequest('Expected a JSON body');
  const store = getStore();

  if (body.mobile) {
    const mobile = body.mobile.replace(/\D/g, '');
    if (mobile.length !== 10) return badRequest('Enter a 10-digit mobile number');
    const result = await issueOtp(store, otpKey('patient', mobile));
    if (!result.ok) return json({ error: 'Too many codes requested', retryAfterSeconds: result.retryAfterSeconds }, 429);
    if (!DEMO_MODE) return json({ error: 'SMS delivery is not configured on this deployment' }, 501);
    return json({ ok: true, channel: 'demo', demoCode: result.code, expiresAt: result.expiresAt });
  }

  if (body.facilityCode && body.staffId) {
    const facility = await store.getFacilityByCode(body.facilityCode);
    if (!facility) return json({ error: 'Hospital code not found' }, 404);
    const staff = await store.getStaff(facility.id, body.staffId);
    if (!staff) return json({ error: 'Staff ID not found at this hospital' }, 404);
    const result = await issueOtp(store, otpKey('staff', `${facility.id}:${staff.staffId}`));
    if (!result.ok) return json({ error: 'Too many codes requested', retryAfterSeconds: result.retryAfterSeconds }, 429);
    if (!DEMO_MODE) return json({ error: 'SMS delivery is not configured on this deployment' }, 501);
    return json({ ok: true, channel: 'demo', demoCode: result.code, expiresAt: result.expiresAt, staffName: staff.name, role: staff.role });
  }

  return badRequest('Send either mobile, or facilityCode with staffId');
}
