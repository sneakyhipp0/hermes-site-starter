import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailHref, requestText, smsHref, validate } from '../lib/contact.mjs';
import { allowedHosts, createContactHandler, deliveryMode } from '../lib/contact-server.mjs';

const NEEDS = ['Leak (urgent)', 'Something else'];
const good = { need: NEEDS[0], name: 'Pat Doe', phone: '(555) 010-0123', email: '', area: 'Bayview 33904', message: 'Water under the sink' };

test('a complete request is valid', () => {
  const r = validate(good, NEEDS);
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, {});
});

test('missing or bad fields are reported', () => {
  const r = validate({ need: 'Free money', name: 'P', phone: '555', email: 'nope', area: '' }, NEEDS);
  assert.deepEqual(Object.keys(r.errors).sort(), ['area', 'email', 'name', 'need', 'phone']);
});

test('control characters and extra spaces are stripped, lengths capped', () => {
  const r = validate({ ...good, name: '  Pat\u0000\n  Doe ', message: 'x'.repeat(5000) }, NEEDS);
  assert.equal(r.value.name, 'Pat Doe');
  assert.equal(r.value.message.length, 1500);
});

test('fallback links are encoded and carry the request', () => {
  const v = validate({ ...good, message: 'A&B ? #1' }, NEEDS).value;
  const sms = smsHref('+15550100142', v, 'demo.example.com');
  assert.ok(sms.startsWith('sms:+15550100142?&body='));
  assert.ok(decodeURIComponent(sms.split('body=')[1]).includes('Details: A&B ? #1'));
  const mail = new URL(emailHref('office@example.com', v, 'demo.example.com'));
  assert.equal(mail.searchParams.get('subject'), `Service request: ${NEEDS[0]} (Bayview 33904)`);
  assert.ok(mail.searchParams.get('body').includes('(Sent from demo.example.com)'));
  assert.ok(!requestText(v).includes('Email:'));
});

test('delivery mode: Resend first, then SMTP, else none', () => {
  assert.equal(deliveryMode({ RESEND_API_KEY: 'k', FORM_FROM: 'a@b.c', SMTP_USER: 'u', SMTP_PASS: 'p' }), 'resend');
  assert.equal(deliveryMode({ RESEND_API_KEY: 'k', SMTP_USER: 'u', SMTP_PASS: 'p' }), 'smtp');
  assert.equal(deliveryMode({}), 'none');
});

// ---- server route
const opts = { needs: NEEDS, inbox: 'office@example.com', siteName: 'Demo Co', siteHost: 'demo.example.com' };
const post = (url, body, headers = {}) => new Request(url, {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
  headers: { 'content-type': 'application/json', origin: new URL(url).origin, ...headers },
});

test('no delivery set: public requests get 503 so the browser falls back', async () => {
  const h = createContactHandler({ ...opts, env: {} });
  assert.equal((await h(post('https://demo.example.com/api/contact', good))).status, 503);
});

test('no delivery set: on the owner PC it answers preview and sends nothing', async () => {
  const h = createContactHandler({ ...opts, env: {} });
  const res = await h(post('http://127.0.0.1:4471/api/contact', good));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).mode, 'preview');
});

test('Resend: sends one email to the inbox with the visitor as reply-to', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return new Response('{}', { status: 200 }); };
  const h = createContactHandler({ ...opts, env: { RESEND_API_KEY: 'test-key', FORM_FROM: 'forms@studio.example' }, fetchImpl });
  const res = await h(post('https://demo.example.com/api/contact', { ...good, email: 'pat@example.com' }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).mode, 'sent');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body.to, ['office@example.com']);
  assert.equal(body.from, '"Demo Co website" <forms@studio.example>');
  assert.equal(body.reply_to, 'pat@example.com');
  assert.match(body.text, /Phone: \(555\) 010-0123/);
  assert.equal(calls[0].init.headers.Authorization, 'Bearer test-key');
});

test('FORM_TO overrides the inbox; a delivery failure is a 502', async () => {
  const sent = [];
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u@x.example', SMTP_PASS: 'p', FORM_TO: 'leads@x.example' }, send: async m => { sent.push(m); } });
  assert.equal((await h(post('https://demo.example.com/api/contact', good))).status, 200);
  assert.equal(sent[0].to, 'leads@x.example');
  const broken = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => { throw new Error('down'); } });
  const orig = console.error; console.error = () => {};
  try { assert.equal((await broken(post('https://demo.example.com/api/contact', good))).status, 502); } finally { console.error = orig; }
});

test('other sites, wrong content type, unknown fields and bad data are refused', async () => {
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => {} });
  const url = 'https://demo.example.com/api/contact';
  assert.equal((await h(post(url, good, { origin: 'https://evil.example' }))).status, 403);
  assert.equal((await h(post(url, good, { 'content-type': 'text/plain' }))).status, 415);
  assert.equal((await h(post(url, { ...good, admin: '1' }))).status, 422);
  assert.equal((await h(post(url, { ...good, phone: '12' }))).status, 422);
  assert.equal((await h(post(url, 'not json'))).status, 400);
});

test('the hidden spam-trap field is silently accepted and not sent', async () => {
  let sent = 0;
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => { sent++; } });
  const res = await h(post('https://demo.example.com/api/contact', { ...good, website: 'http://spam.example' }));
  assert.equal(res.status, 200);
  assert.equal(sent, 0);
});

test('too many requests from one visitor are limited; other visitors are not', async () => {
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => {}, limit: 2, now: () => 1000 });
  const url = 'https://demo.example.com/api/contact';
  const a = { 'x-forwarded-for': '203.0.113.5' };
  await h(post(url, good, a)); await h(post(url, good, a));
  assert.equal((await h(post(url, good, a))).status, 429);
  assert.equal((await h(post(url, good, { 'x-forwarded-for': '203.0.113.9' }))).status, 200);
});

test('emails per hour are capped even across many visitors', async () => {
  let sent = 0;
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => { sent++; }, sendsPerHour: 2, now: () => 5000 });
  const url = 'https://demo.example.com/api/contact';
  for (const ip of ['198.51.100.1', '198.51.100.2', '198.51.100.3']) await h(post(url, good, { 'x-forwarded-for': ip }));
  assert.equal(sent, 2);
});

test('forged forwarded-host headers do not let another site post the form', async () => {
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => {} });
  const res = await h(post('https://demo.example.com/api/contact', good, { origin: 'https://evil.example', 'x-forwarded-host': 'evil.example', host: 'evil.example' }));
  assert.equal(res.status, 403);
});

test('allowed origins: the site with and without www, and Vercel addresses', async () => {
  const env = { SMTP_USER: 'u', SMTP_PASS: 'p', VERCEL_BRANCH_URL: 'demo-git-main-team.vercel.app' };
  assert.deepEqual([...allowedHosts('demo.example.com', env)].sort(),
    ['demo-git-main-team.vercel.app', 'demo.example.com', 'www.demo.example.com']);
  const h = createContactHandler({ ...opts, env, send: async () => {} });
  const res = await h(post('https://demo-git-main-team.vercel.app/api/contact', good));
  assert.equal(res.status, 200);
});

test('message line breaks survive Windows, old Mac and Unix endings', () => {
  const m = validate({ ...good, message: 'Line one\r\nLine two\rLine three\n  Line four\u0007' }, NEEDS).value.message;
  assert.equal(m, 'Line one\nLine two\nLine three\nLine four');
});

test('onSent runs only after a real send, and its errors never fail the request', async () => {
  const seen = [];
  const h = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => {}, onSent: async req => { seen.push(req.url); } });
  assert.equal((await h(post('https://demo.example.com/api/contact', good))).status, 200);
  assert.equal((await h(post('https://demo.example.com/api/contact', { ...good, website: 'http://spam.example' }))).status, 200);
  assert.deepEqual(seen, ['https://demo.example.com/api/contact']);
  const preview = createContactHandler({ ...opts, env: {}, onSent: async () => { seen.push('preview'); } });
  assert.equal((await preview(post('http://127.0.0.1:4471/api/contact', good))).status, 200);
  const failing = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => { throw new Error('down'); }, onSent: async () => { seen.push('failed'); } });
  const orig = console.error; console.error = () => {};
  try { assert.equal((await failing(post('https://demo.example.com/api/contact', good))).status, 502); } finally { console.error = orig; }
  const throwing = createContactHandler({ ...opts, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, send: async () => {}, onSent: async () => { throw new Error('analytics down'); } });
  assert.equal((await throwing(post('https://demo.example.com/api/contact', good))).status, 200);
  assert.deepEqual(seen, ['https://demo.example.com/api/contact']);
});
