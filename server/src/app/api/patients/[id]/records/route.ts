import { json, requireSession } from '../../../../../lib/http';
import { getStore } from '../../../../../lib/store';

/**
 * GET /api/patients/:id/records — the doctor's health card for a patient in
 * their own facility. Clerk access is allowed so the operator can check a
 * walk-in. Nothing is synthesised: a patient with no history gets empty lists.
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireSession(request, ['DOCTOR', 'CLERK']);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const store = getStore();
  const patient = await store.getPatientById(id);
  if (!patient) return json({ ok: true, patient: null, conditions: [], prescriptions: [] });
  const [conditions, prescriptions] = await Promise.all([
    store.listConditions(id),
    store.listPrescriptions(id),
  ]);
  return json({ ok: true, patient, conditions, prescriptions });
}
