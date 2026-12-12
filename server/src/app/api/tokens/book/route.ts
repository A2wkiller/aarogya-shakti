import { badRequest, json, readJson, requireSession } from '../../../../lib/http';
import { getStore } from '../../../../lib/store';

interface Body {
  doctorId?: string;
  slotTime?: string;
}

/** POST /api/tokens/book — a signed-in patient books a slot. Written to the store. */
export async function POST(request: Request) {
  const auth = await requireSession(request, ['PATIENT']);
  if (!auth.ok) return auth.response;

  const body = await readJson<Body>(request);
  if (!body?.doctorId) return badRequest('doctorId is required');

  const store = getStore();
  const doctor = await store.getDoctor(body.doctorId);
  if (!doctor) return json({ error: 'Doctor not found' }, 404);

  const existing = await store.listTokensForPatient(auth.session.userId);
  const alreadyQueued = existing.find(
    (t) => t.doctorId === doctor.id && (t.status === 'waiting' || t.status === 'called' || t.status === 'inside'),
  );
  if (alreadyQueued) {
    return json({ error: 'You already have an active token with this doctor', token: alreadyQueued }, 409);
  }

  let slotTime = new Date().toISOString();
  if (body.slotTime) {
    const requested = new Date(body.slotTime);
    if (Number.isNaN(requested.getTime())) return badRequest('slotTime is not a valid date');
    if (requested.getTime() < Date.now() - 60_000) return badRequest('That slot is in the past');
    slotTime = requested.toISOString();
  }

  const patient = await store.getPatientById(auth.session.userId);
  const token = await store.createToken({
    patientId: auth.session.userId,
    patientName: patient?.name ?? auth.session.name ?? 'Patient',
    facilityId: doctor.facilityId,
    doctorId: doctor.id,
    slotTime,
  });
  return json({ ok: true, token }, 201);
}

/** GET /api/tokens/book — the caller's own tokens, newest first. */
export async function GET(request: Request) {
  const auth = await requireSession(request, ['PATIENT']);
  if (!auth.ok) return auth.response;
  const store = getStore();
  const tokens = await store.listTokensForPatient(auth.session.userId);
  return json({ ok: true, tokens });
}
