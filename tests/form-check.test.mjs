import test from 'node:test';
import assert from 'node:assert/strict';
import { createFormCheck, errorCode } from '../lib/form-check.mjs';

const TOKEN = 'k'.repeat(40);
const req = auth => new Request('https://example.com/api/contact/check', { headers: auth ? { authorization: auth } : {} });
const smtpEnv = { STUDIO_CHECK_TOKEN: TOKEN, SMTP_USER: 'owner@example.com', SMTP_PASS: 'abcd efgh ijkl mnop' };

test('no token set, a wrong token or none at all: a plain 404, and no login is tried', async () => {
  let logins = 0;
  const login = async () => { logins++; };
  for (const [env, auth] of [[{ ...smtpEnv, STUDIO_CHECK_TOKEN: '' }, `Bearer ${TOKEN}`], [{ ...smtpEnv, STUDIO_CHECK_TOKEN: 'short' }, 'Bearer short'],
    [smtpEnv, `Bearer ${'x'.repeat(40)}`], [smtpEnv, null], [smtpEnv, TOKEN]]) {
    const r = await createFormCheck({ env, login })(req(auth));
    assert.equal(r.status, 404);
  }
  assert.equal(logins, 0);
});

test('the right token logs in and sends nothing; a refused login reports only its code', async () => {
  const ok = await createFormCheck({ env: smtpEnv, login: async () => {} })(req(`Bearer ${TOKEN}`));
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true, mode: 'smtp' });
  const refused = Object.assign(new Error('535-5.7.8 Username and Password not accepted for owner@example.com'), { code: 'EAUTH', responseCode: 535 });
  const bad = await createFormCheck({ env: smtpEnv, login: async () => { throw refused; } })(req(`Bearer ${TOKEN}`));
  const body = await bad.json();
  assert.deepEqual(body, { ok: false, mode: 'smtp', error: 'EAUTH 535' });
  assert.ok(!JSON.stringify(body).includes('owner@example.com'));
});

test('no email settings, and a second check within 30 s', async () => {
  const none = await createFormCheck({ env: { STUDIO_CHECK_TOKEN: TOKEN } })(req(`Bearer ${TOKEN}`));
  assert.deepEqual(await none.json(), { ok: false, mode: 'none', error: 'NO_SETTINGS' });
  let t = 0;
  const check = createFormCheck({ env: smtpEnv, login: async () => {}, now: () => t });
  assert.equal((await check(req(`Bearer ${TOKEN}`))).status, 200);
  t = 5000;
  assert.equal((await check(req(`Bearer ${TOKEN}`))).status, 429);
  t = 31000;
  assert.equal((await check(req(`Bearer ${TOKEN}`))).status, 200);
});

test('Resend: a working key, a sending-only key, a rejected key', async () => {
  const env = { STUDIO_CHECK_TOKEN: TOKEN, RESEND_API_KEY: 're_test123456', FORM_FROM: 'web@example.com' };
  const answer = (status, body) => async () => new Response(JSON.stringify(body), { status });
  const run = async f => (await createFormCheck({ env, fetchImpl: f })(req(`Bearer ${TOKEN}`))).json();
  assert.deepEqual(await run(answer(200, { data: [] })), { ok: true, mode: 'resend' });
  assert.deepEqual(await run(answer(401, { name: 'restricted_api_key' })), { ok: true, mode: 'resend' });
  assert.deepEqual(await run(answer(401, { name: 'validation_error' })), { ok: false, mode: 'resend', error: 'HTTP_401' });
});

test('error codes never carry a message', () => {
  assert.equal(errorCode({ code: 'ETIMEDOUT' }), 'ETIMEDOUT');
  assert.equal(errorCode({ responseCode: 535 }), 'SMTP 535');
  assert.equal(errorCode({ code: 'not a code: secret' }), 'ERROR');
  assert.equal(errorCode(new Error('owner@example.com')), 'ERROR');
});
