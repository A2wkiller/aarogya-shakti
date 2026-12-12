import { timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { emergencyPinSource } from '../../../../../../lib/config';
import { badRequest, json, readJson, requireSession } from '../../../../../../lib/http';
import { getStore } from '../../../../../../lib/store';

interface Body {
  reason?: string;
  pin?: string;
}

function pinMatches(supplied: string, expected: string): boolean {
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * POST /api/queue/tokens/:id/emergency
 * Clerk only. The PIN is checked here, on the server, against EMERGENCY_PIN_HASH
 * (bcrypt). It is never shipped to the browser for comparison.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireSession(request, ['CLERK']);
  if (!auth.ok) return auth.response;

  const source = emergencyPinSource();
  if (!source) return json({ error: 'Emergency override is not configured on this deployment' }, 503);

  const body = await readJson<Body>(request);
  if (!body?.pin || !body.reason) return badRequest('pin and reason are required');

  const valid = source.kind === 'hash'
    ? await bcrypt.compare(body.pin, source.value)
    : pinMatches(body.pin, source.value);
  if (!valid) return json({ error: 'Emergency PIN rejected' }, 403);

  const { id } = await context.params;
  const store = getStore();
  const token = await store.getToken(id);
  if (!token || token.facilityId !== auth.session.facilityId) {
    return json({ error: 'Token not found' }, 404);
  }
  const updated = await store.promoteEmergency(id, body.reason.trim());
  return json({ ok: true, token: updated });
}
