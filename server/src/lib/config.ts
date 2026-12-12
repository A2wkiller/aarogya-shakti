const isProduction = process.env.NODE_ENV === 'production';

/**
 * Demo mode is on unless explicitly turned off. In demo mode the API returns the
 * one-time code in its response and accepts a documented demo emergency PIN, so
 * the app can be run and reviewed without an SMS provider. It is never on in
 * production: see `assertProductionConfig`.
 */
export const DEMO_MODE = process.env.AAROGYA_DEMO_MODE !== 'false';

let cachedSecret: string | null = null;

export function getJwtSecret(): string {
  if (cachedSecret) return cachedSecret;
  const fromEnv = process.env.JWT_SECRET;
  if (fromEnv && fromEnv.length >= 32) {
    cachedSecret = fromEnv;
    return cachedSecret;
  }
  if (!DEMO_MODE) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }
  // Demo mode: a random secret per process. Sessions end when the server
  // restarts. There is deliberately no hardcoded fallback secret, and this
  // branch is unreachable when AAROGYA_DEMO_MODE=false.
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  cachedSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  console.warn('[aarogya] JWT_SECRET is not set: using a random per-process secret. Sessions end on restart. Set JWT_SECRET for anything real.');
  return cachedSecret;
}

export const SESSION_COOKIE = 'aarogya_session';
export const PATIENT_SESSION_SECONDS = 60 * 60 * 24 * 7;
export const STAFF_SESSION_SECONDS = 60 * 60 * 12;

export const OTP_TTL_SECONDS = 5 * 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_PER_HOUR = 3;

export const DEMO_EMERGENCY_PIN = '1234';

/**
 * Emergency PIN. Set EMERGENCY_PIN_HASH (bcrypt) for anything real. The plain
 * EMERGENCY_PIN is only read in demo mode. With neither set the emergency
 * endpoint refuses to run rather than falling back to a known code.
 */
export function emergencyPinSource(): { kind: 'hash'; value: string } | { kind: 'plain'; value: string } | null {
  const hash = process.env.EMERGENCY_PIN_HASH;
  if (hash) return { kind: 'hash', value: hash };
  if (DEMO_MODE) {
    const plain = process.env.EMERGENCY_PIN || DEMO_EMERGENCY_PIN;
    return { kind: 'plain', value: plain };
  }
  return null;
}

export function assertProductionConfig(): void {
  if (!isProduction) return;
  if (DEMO_MODE) throw new Error('AAROGYA_DEMO_MODE must be false in production');
  if (!emergencyPinSource() || emergencyPinSource()?.kind !== 'hash') {
    throw new Error('EMERGENCY_PIN_HASH must be set in production');
  }
}
