import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { getJwtSecret, OTP_MAX_ATTEMPTS, OTP_MAX_PER_HOUR, OTP_RESEND_COOLDOWN_SECONDS, OTP_TTL_SECONDS } from './config';
import type { OtpRecord, Store } from './store/types';

export type OtpIssue =
  | { ok: true; code: string; expiresAt: number }
  | { ok: false; reason: 'cooldown' | 'rate_limited'; retryAfterSeconds: number };

export type OtpVerify = 'ok' | 'missing' | 'expired' | 'locked' | 'mismatch';

export function otpKey(kind: 'patient' | 'staff', id: string): string {
  return `${kind}:${id}`;
}

function hash(code: string): string {
  return createHmac('sha256', getJwtSecret()).update(code).digest('hex');
}

function sameHash(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function issueOtp(store: Store, key: string): Promise<OtpIssue> {
  const now = Date.now();
  const existing = await store.getOtp(key);
  if (existing) {
    const sinceSend = Math.floor((now - existing.lastSentAt) / 1000);
    if (sinceSend < OTP_RESEND_COOLDOWN_SECONDS) {
      return { ok: false, reason: 'cooldown', retryAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS - sinceSend };
    }
    const hourStart = now - existing.hourStartedAt > 3600_000 ? now : existing.hourStartedAt;
    const sendsThisHour = hourStart === now ? 0 : existing.sendsThisHour;
    if (sendsThisHour >= OTP_MAX_PER_HOUR) {
      return { ok: false, reason: 'rate_limited', retryAfterSeconds: Math.ceil((existing.hourStartedAt + 3600_000 - now) / 1000) };
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await store.saveOtp({
      key,
      codeHash: hash(code),
      expiresAt: now + OTP_TTL_SECONDS * 1000,
      attempts: 0,
      createdAt: now,
      lastSentAt: now,
      sendsThisHour: sendsThisHour + 1,
      hourStartedAt: hourStart,
    });
    return { ok: true, code, expiresAt: now + OTP_TTL_SECONDS * 1000 };
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const record: OtpRecord = {
    key,
    codeHash: hash(code),
    expiresAt: now + OTP_TTL_SECONDS * 1000,
    attempts: 0,
    createdAt: now,
    lastSentAt: now,
    sendsThisHour: 1,
    hourStartedAt: now,
  };
  await store.saveOtp(record);
  return { ok: true, code, expiresAt: record.expiresAt };
}

export async function verifyOtp(store: Store, key: string, code: string): Promise<OtpVerify> {
  const record = await store.getOtp(key);
  if (!record) return 'missing';
  if (Date.now() > record.expiresAt) {
    await store.deleteOtp(key);
    return 'expired';
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await store.deleteOtp(key);
    return 'locked';
  }
  if (!sameHash(record.codeHash, hash(code))) {
    const attempts = record.attempts + 1;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await store.deleteOtp(key);
      return 'locked';
    }
    await store.saveOtp({ ...record, attempts });
    return 'mismatch';
  }
  await store.deleteOtp(key);
  return 'ok';
}
