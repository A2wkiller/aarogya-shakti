import { beforeEach, describe, expect, it } from 'vitest';
import { POST as requestOtp } from '../src/app/api/auth/otp/request/route';
import { POST as verifyOtpRoute } from '../src/app/api/auth/otp/verify/route';
import { POST as staffLogin } from '../src/app/api/auth/staff/login/route';
import { GET as meRoute } from '../src/app/api/auth/me/route';
import { verifyToken } from '../src/lib/auth';
import { resetAll, jsonRequest, getRequest, setCookieOf } from './helpers';

const body = async (response: Response) => (await response.json()) as Record<string, unknown>;

beforeEach(() => resetAll());

describe('patient one-time code', () => {
  it('returns a demo code and accepts it exactly once', async () => {
    const request = await requestOtp(jsonRequest({ mobile: '9876543210' }));
    expect(request.status).toBe(200);
    const { demoCode } = await body(request);
    expect(String(demoCode)).toMatch(/^\d{6}$/);

    const verified = await verifyOtpRoute(jsonRequest({ mobile: '9876543210', code: demoCode }));
    expect(verified.status).toBe(200);
    const cookie = setCookieOf(verified);
    expect(cookie).toBeTruthy();

    const session = await verifyToken(cookie!.split('=')[1]);
    expect(session?.role).toBe('PATIENT');
    expect(session?.userId).toBe('pat-1');

    const replay = await verifyOtpRoute(jsonRequest({ mobile: '9876543210', code: demoCode }));
    expect(replay.status).toBe(400);
  });

  it('rejects a wrong code and never sets a cookie', async () => {
    await requestOtp(jsonRequest({ mobile: '9876543210' }));
    const response = await verifyOtpRoute(jsonRequest({ mobile: '9876543210', code: '000000' }));
    expect(response.status).toBe(400);
    expect(setCookieOf(response)).toBeNull();
  });

  it('locks the code after five wrong attempts', async () => {
    await requestOtp(jsonRequest({ mobile: '9876543210' }));
    for (let i = 0; i < 4; i += 1) {
      const attempt = await verifyOtpRoute(jsonRequest({ mobile: '9876543210', code: '111111' }));
      expect(attempt.status).toBe(400);
    }
    const fifth = await verifyOtpRoute(jsonRequest({ mobile: '9876543210', code: '111111' }));
    expect(fifth.status).toBe(429);
  });

  it('rate limits a second code inside the resend cooldown', async () => {
    const first = await requestOtp(jsonRequest({ mobile: '9876543210' }));
    expect(first.status).toBe(200);
    const second = await requestOtp(jsonRequest({ mobile: '9876543210' }));
    expect(second.status).toBe(429);
    const payload = await body(second);
    expect(Number(payload.retryAfterSeconds)).toBeGreaterThan(0);
  });

  it('validates the mobile number', async () => {
    const response = await requestOtp(jsonRequest({ mobile: '123' }));
    expect(response.status).toBe(400);
  });
});

describe('staff login', () => {
  it('refuses an unknown hospital or staff id', async () => {
    expect((await requestOtp(jsonRequest({ facilityCode: 'NOPE-1', staffId: 'OPR-0003' }))).status).toBe(404);
    expect((await requestOtp(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'OPR-9999' }))).status).toBe(404);
  });

  it('issues a role scoped session for a clerk', async () => {
    const request = await requestOtp(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'OPR-0003' }));
    expect(request.status).toBe(200);
    const { demoCode } = await body(request);
    const login = await staffLogin(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'OPR-0003', code: demoCode }));
    expect(login.status).toBe(200);
    const session = await verifyToken(setCookieOf(login)!.split('=')[1]);
    expect(session?.role).toBe('CLERK');
    expect(session?.facilityId).toBe('fac-demo');
  });

  it('gives a doctor session a doctorId', async () => {
    const request = await requestOtp(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'DOC-0042' }));
    const { demoCode } = await body(request);
    const login = await staffLogin(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'DOC-0042', code: demoCode }));
    const session = await verifyToken(setCookieOf(login)!.split('=')[1]);
    expect(session?.role).toBe('DOCTOR');
    expect(session?.doctorId).toBe('doc-sharma');
  });

  it('rejects a wrong staff code', async () => {
    await requestOtp(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'OPR-0003' }));
    const login = await staffLogin(jsonRequest({ facilityCode: 'HOSP-001', staffId: 'OPR-0003', code: '999999' }));
    expect(login.status).toBe(400);
    expect(setCookieOf(login)).toBeNull();
  });
});

describe('sessions', () => {
  it('answers /api/auth/me only with a valid cookie', async () => {
    expect((await meRoute(getRequest())).status).toBe(401);
    expect((await meRoute(getRequest('http://localhost/api', 'aarogya_session=garbage'))).status).toBe(401);
  });
});
