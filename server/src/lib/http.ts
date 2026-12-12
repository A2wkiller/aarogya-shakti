import { SESSION_COOKIE } from './config';
import { verifyToken, type Role, type SessionPayload } from './auth';

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

/**
 * Secure cookies by default in production. Set COOKIE_SECURE=false only when
 * serving over plain http on localhost.
 */
function cookieSecure(): boolean {
  const explicit = process.env.COOKIE_SECURE;
  if (explicit) return explicit === 'true';
  return process.env.NODE_ENV === 'production';
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (cookieSecure()) attrs.push('Secure');
  return attrs.join('; ');
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function getSession(request: Request): Promise<SessionPayload | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  return verifyToken(token);
}

export type AuthResult = { ok: true; session: SessionPayload } | { ok: false; response: Response };

export async function requireSession(request: Request, roles?: Role[]): Promise<AuthResult> {
  const session = await getSession(request);
  if (!session) return { ok: false, response: json({ error: 'Unauthorized' }, 401) };
  if (roles && !roles.includes(session.role)) {
    return { ok: false, response: json({ error: 'Forbidden' }, 403) };
  }
  return { ok: true, session };
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function badRequest(message: string): Response {
  return json({ error: message }, 400);
}
