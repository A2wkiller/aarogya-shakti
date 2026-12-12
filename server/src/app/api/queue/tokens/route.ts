import { badRequest, json, readJson, requireSession } from '../../../../lib/http';
import { getStore } from '../../../../lib/store';

/** GET /api/queue/tokens?doctorId=... — the live queue for the caller's facility. */
export async function GET(request: Request) {
  const auth = await requireSession(request, ['CLERK', 'DOCTOR']);
  if (!auth.ok) return auth.response;
  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get('doctorId') ?? auth.session.doctorId ?? undefined;
  const store = getStore();
  const tokens = await store.listTokens(auth.session.facilityId!, doctorId);
  return json({ ok: true, tokens });
}

interface WalkInBody {
  patientName?: string;
  mobile?: string;
  doctorId?: string;
  isEmergency?: boolean;
  reason?: string;
}

/** POST /api/queue/tokens — clerk registers a walk-in and it is written to the store. */
export async function POST(request: Request) {
  const auth = await requireSession(request, ['CLERK']);
  if (!auth.ok) return auth.response;
  const body = await readJson<WalkInBody>(request);
  if (!body?.patientName || !body.doctorId) return badRequest('patientName and doctorId are required');

  const store = getStore();
  const doctor = await store.getDoctor(body.doctorId);
  if (!doctor || doctor.facilityId !== auth.session.facilityId) {
    return json({ error: 'Unknown doctor for this facility' }, 404);
  }

  const patient = body.mobile
    ? await store.upsertPatient({ mobile: body.mobile.replace(/\D/g, ''), name: body.patientName.trim(), age: 0 })
    : null;

  const token = await store.createToken({
    patientId: patient?.id ?? `walkin-${Date.now()}`,
    patientName: body.patientName.trim(),
    facilityId: auth.session.facilityId!,
    doctorId: doctor.id,
    isEmergency: Boolean(body.isEmergency),
    emergencyReason: body.reason ?? null,
  });

  return json({ ok: true, token }, 201);
}
