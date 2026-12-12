import { beforeEach, describe, expect, it } from 'vitest';
import { GET as listTokens, POST as createToken } from '../src/app/api/queue/tokens/route';
import { PATCH as patchToken } from '../src/app/api/queue/tokens/[id]/route';
import { POST as emergency } from '../src/app/api/queue/tokens/[id]/emergency/route';
import { PATCH as advance } from '../src/app/api/queue/advance/route';
import { PATCH as doctorStatus } from '../src/app/api/doctors/[id]/status/route';
import { POST as book, GET as myTokens } from '../src/app/api/tokens/book/route';
import { GET as records } from '../src/app/api/patients/me/records/route';
import { resetAll, cookieFor, jsonRequest, getRequest, params } from './helpers';

const body = async (response: Response) => (await response.json()) as any;

beforeEach(() => resetAll());

describe('queue reads', () => {
  it('rejects an anonymous caller', async () => {
    expect((await listTokens(getRequest('http://localhost/api/queue/tokens'))).status).toBe(401);
  });

  it('rejects a patient', async () => {
    const cookie = await cookieFor('PATIENT');
    expect((await listTokens(getRequest('http://localhost/api/queue/tokens', cookie))).status).toBe(403);
  });

  it('returns the queue for a clerk', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await listTokens(getRequest('http://localhost/api/queue/tokens?doctorId=doc-sharma', cookie));
    expect(response.status).toBe(200);
    const { tokens } = await body(response);
    expect(tokens.length).toBe(3);
    expect(tokens[0].tokenNumber).toBe(1);
  });
});

describe('clerk actions persist', () => {
  it('advance moves inside to done and the next waiting to called', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await advance(jsonRequest({ doctorId: 'doc-sharma' }, cookie, 'PATCH'));
    expect(response.status).toBe(200);
    const { queue } = await body(response);
    const statuses = queue.map((t: any) => `${t.tokenNumber}:${t.status}`);
    expect(statuses).toContain('2:called');

    const after = await body(await listTokens(getRequest('http://localhost/api/queue/tokens?doctorId=doc-sharma', cookie)));
    expect(after.tokens.map((t: any) => t.status)).not.toContain('inside');
    expect(after.tokens.find((t: any) => t.id === 'tok-1')).toBeUndefined();
  });

  it('skip is written to the store, not just the browser', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await patchToken(jsonRequest({ status: 'skipped' }, cookie, 'PATCH'), params('tok-3'));
    expect(response.status).toBe(200);
    const after = await body(await listTokens(getRequest('http://localhost/api/queue/tokens?doctorId=doc-sharma', cookie)));
    expect(after.tokens.find((t: any) => t.id === 'tok-3')).toBeUndefined();
  });

  it('refuses an unknown token and an unknown status', async () => {
    const cookie = await cookieFor('CLERK');
    expect((await patchToken(jsonRequest({ status: 'done' }, cookie, 'PATCH'), params('nope'))).status).toBe(404);
    expect((await patchToken(jsonRequest({ status: 'exploded' }, cookie, 'PATCH'), params('tok-2'))).status).toBe(400);
  });

  it('a patient cannot move the queue', async () => {
    const cookie = await cookieFor('PATIENT');
    expect((await patchToken(jsonRequest({ status: 'done' }, cookie, 'PATCH'), params('tok-2'))).status).toBe(403);
    expect((await advance(jsonRequest({ doctorId: 'doc-sharma' }, cookie, 'PATCH'))).status).toBe(403);
  });

  it('registers a walk-in token', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await createToken(jsonRequest({ patientName: 'Walk In', doctorId: 'doc-sharma' }, cookie));
    expect(response.status).toBe(201);
    const { token } = await body(response);
    expect(token.status).toBe('waiting');
    expect(token.tokenNumber).toBe(4);
  });
});

describe('emergency override', () => {
  it('checks the PIN on the server and refuses a wrong one', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await emergency(jsonRequest({ reason: 'collapse', pin: '9999' }, cookie), params('tok-3'));
    expect(response.status).toBe(403);
  });

  it('promotes the token to the front when the PIN is right', async () => {
    const cookie = await cookieFor('CLERK');
    const response = await emergency(jsonRequest({ reason: 'collapse', pin: '1234' }, cookie), params('tok-3'));
    expect(response.status).toBe(200);
    const { token } = await body(response);
    expect(token.isEmergency).toBe(true);
    expect(token.priority).toBe(1);

    const queue = await body(await listTokens(getRequest('http://localhost/api/queue/tokens?doctorId=doc-sharma', cookie)));
    expect(queue.tokens[0].id).toBe('tok-3');
  });

  it('a doctor cannot flag an emergency', async () => {
    const cookie = await cookieFor('DOCTOR');
    const response = await emergency(jsonRequest({ reason: 'collapse', pin: '1234' }, cookie), params('tok-3'));
    expect(response.status).toBe(403);
  });
});

describe('doctor status', () => {
  it('lets a doctor set their own status only', async () => {
    const cookie = await cookieFor('DOCTOR');
    const own = await doctorStatus(jsonRequest({ status: 'break' }, cookie, 'PATCH'), params('doc-sharma'));
    expect(own.status).toBe(200);
    const other = await doctorStatus(jsonRequest({ status: 'break' }, cookie, 'PATCH'), params('doc-iyer'));
    expect(other.status).toBe(403);
  });
});

describe('patient booking and records', () => {
  it('books a slot and refuses a duplicate active token', async () => {
    const cookie = await cookieFor('PATIENT');
    const duplicate = await book(jsonRequest({ doctorId: 'doc-sharma' }, cookie));
    expect(duplicate.status).toBe(409);

    const created = await book(jsonRequest({ doctorId: 'doc-iyer' }, cookie));
    expect(created.status).toBe(201);
    const { token } = await body(created);
    expect(token.doctorId).toBe('doc-iyer');

    const mine = await body(await myTokens(getRequest('http://localhost/api/tokens/book', cookie)));
    expect(mine.tokens.some((t: any) => t.doctorId === 'doc-iyer')).toBe(true);
  });

  it('returns the patients own records', async () => {
    const cookie = await cookieFor('PATIENT');
    const response = await records(getRequest('http://localhost/api/patients/me/records', cookie));
    expect(response.status).toBe(200);
    const payload = await body(response);
    expect(payload.conditions[0].label).toBe('Type 2 Diabetes');
    expect(payload.prescriptions.length).toBe(1);
  });

  it('gives a patient with no history empty records rather than invented ones', async () => {
    const cookie = await cookieFor('PATIENT', { userId: 'pat-3' });
    const payload = await body(await records(getRequest('http://localhost/api/patients/me/records', cookie)));
    expect(payload.conditions).toEqual([]);
    expect(payload.prescriptions).toEqual([]);
  });
});
