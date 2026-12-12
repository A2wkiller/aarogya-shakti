import { json, requireSession } from '../../../../../lib/http';
import { getStore } from '../../../../../lib/store';

/**
 * GET /api/patients/me/records
 * Reads conditions and prescriptions from the store. A new patient gets empty
 * lists: nothing is invented.
 */
export async function GET(request: Request) {
  const auth = await requireSession(request, ['PATIENT']);
  if (!auth.ok) return auth.response;
  const store = getStore();
  const [patient, conditions, prescriptions] = await Promise.all([
    store.getPatientById(auth.session.userId),
    store.listConditions(auth.session.userId),
    store.listPrescriptions(auth.session.userId),
  ]);
  return json({ ok: true, patient, conditions, prescriptions });
}
