import { json, requireSession } from '../../../lib/http';
import { getStore } from '../../../lib/store';

/**
 * GET /api/doctors — the doctors a signed-in patient can book, plus their OPD
 * status. Any session can read it: it is the booking directory, not patient data.
 */
export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const store = getStore();
  const facilityId = auth.session.facilityId;
  if (facilityId) {
    return json({ ok: true, doctors: await store.listDoctors(facilityId) });
  }

  // A patient session has no facility, so list every facility's doctors.
  const facilities = await store.listFacilities();
  const doctors = (await Promise.all(facilities.map((f) => store.listDoctors(f.id)))).flat();
  return json({ ok: true, doctors });
}
