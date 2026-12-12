import { badRequest, json, readJson, requireSession } from '../../../../../lib/http';
import { getStore } from '../../../../../lib/store';
import type { DoctorStatus } from '../../../../../lib/store/types';

const ALLOWED: DoctorStatus[] = ['in', 'away_operation', 'away_emergency', 'break', 'ended'];

interface Body {
  status?: DoctorStatus;
  estimatedReturn?: string | null;
}

/** PATCH /api/doctors/:id/status — a doctor can only change their own status. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireSession(request, ['DOCTOR']);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (auth.session.doctorId !== id) return json({ error: 'Forbidden' }, 403);

  const body = await readJson<Body>(request);
  if (!body?.status || !ALLOWED.includes(body.status)) {
    return badRequest(`status must be one of ${ALLOWED.join(', ')}`);
  }
  const store = getStore();
  const doctor = await store.getDoctor(id);
  if (!doctor || doctor.facilityId !== auth.session.facilityId) {
    return json({ error: 'Doctor not found' }, 404);
  }
  const updated = await store.updateDoctorStatus(id, body.status, body.estimatedReturn ?? null);
  return json({ ok: true, doctor: updated });
}
