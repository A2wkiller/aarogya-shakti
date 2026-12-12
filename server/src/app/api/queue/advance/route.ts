import { json, readJson, requireSession } from '../../../../lib/http';
import { getStore } from '../../../../lib/store';

interface Body {
  doctorId?: string;
}

/**
 * PATCH /api/queue/advance — "Send Next In".
 * inside -> done, called -> inside, next waiting -> called. One store call so
 * the three moves land together.
 */
export async function PATCH(request: Request) {
  const auth = await requireSession(request, ['CLERK']);
  if (!auth.ok) return auth.response;
  const body = await readJson<Body>(request);
  const doctorId = body?.doctorId;
  if (!doctorId) return json({ error: 'doctorId is required' }, 400);

  const store = getStore();
  const doctor = await store.getDoctor(doctorId);
  if (!doctor || doctor.facilityId !== auth.session.facilityId) {
    return json({ error: 'Unknown doctor for this facility' }, 404);
  }
  const result = await store.advanceQueue(auth.session.facilityId!, doctorId);
  return json({ ok: true, ...result });
}
