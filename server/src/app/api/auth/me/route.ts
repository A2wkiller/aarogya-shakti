import { getSession, json } from '../../../../lib/http';
import { getStore } from '../../../../lib/store';

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return json({ error: 'Unauthorized' }, 401);
  const store = getStore();
  const profile = session.role === 'PATIENT' ? await store.getPatientById(session.userId) : null;
  return json({ session, profile });
}
