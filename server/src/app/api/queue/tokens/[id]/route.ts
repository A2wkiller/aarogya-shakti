import { badRequest, json, readJson, requireSession } from '../../../../../lib/http';
import { getStore } from '../../../../../lib/store';
import type { TokenStatus } from '../../../../../lib/store/types';

const ALLOWED: TokenStatus[] = ['waiting', 'called', 'inside', 'done', 'skipped'];

interface Body {
  status?: TokenStatus;
}

/** PATCH /api/queue/tokens/:id — clerk moves a token between states. Persisted. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireSession(request, ['CLERK']);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<Body>(request);
  if (!body?.status || !ALLOWED.includes(body.status)) {
    return badRequest(`status must be one of ${ALLOWED.join(', ')}`);
  }

  const store = getStore();
  const token = await store.getToken(id);
  if (!token || token.facilityId !== auth.session.facilityId) {
    return json({ error: 'Token not found' }, 404);
  }
  const updated = await store.updateTokenStatus(id, body.status);
  return json({ ok: true, token: updated });
}
