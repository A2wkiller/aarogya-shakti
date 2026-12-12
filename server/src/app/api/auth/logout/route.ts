import { clearSessionCookie, json } from '../../../../lib/http';

export async function POST() {
  const response = json({ ok: true });
  response.headers.append('Set-Cookie', clearSessionCookie());
  return response;
}
