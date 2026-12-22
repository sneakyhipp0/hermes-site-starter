// Site Studio's daily contact-form check (app/api/contact/check/route.ts). Sends NO email.
//
// Studio calls GET /api/contact/check with "Authorization: Bearer <STUDIO_CHECK_TOKEN>" once a day. The route then
// logs in to the form's email account (SMTP: the same Gmail / Workspace login the form sends with) or asks Resend
// whether the key works, logs straight out, and answers {ok, mode, error?}. `error` is only a short code
// (EAUTH, ETIMEDOUT, HTTP 401…), never a server message, address or password.
//
// Without STUDIO_CHECK_TOKEN on Vercel (Studio sets it, as Sensitive), or with a wrong or missing token, the address
// answers 404 like any page that does not exist, so it tells strangers nothing and cannot be used to try logins.
import { createHash, timingSafeEqual } from 'node:crypto';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const json = (status, body) => Response.json(body, { status, headers });
const notFound = () => new Response('Not found', { status: 404, headers });
const digest = s => createHash('sha256').update(String(s)).digest();

export function deliveryMode(env) {
  if (env.RESEND_API_KEY && env.FORM_FROM) return 'resend';
  if (env.SMTP_USER && env.SMTP_PASS) return 'smtp';
  return 'none';
}

/** A short, safe code for what went wrong (nodemailer sets code/responseCode; nothing else is passed on). */
export function errorCode(e) {
  const code = typeof e?.code === 'string' && /^[A-Z][A-Z0-9_]{1,23}$/.test(e.code) ? e.code : '';
  const smtp = Number.isInteger(e?.responseCode) ? ` ${e.responseCode}` : '';
  if (code || smtp) return (code || 'SMTP') + smtp;
  return e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'ETIMEDOUT' : 'ERROR';
}

async function smtpLogin(env) {
  const { default: nodemailer } = await import('nodemailer');
  const port = Number(env.SMTP_PORT || 465);
  const host = env.SMTP_HOST || 'smtp.gmail.com';
  const gmail = /(^|\.)gmail\.com$|(^|\.)googlemail\.com$/i.test(host);
  const transport = nodemailer.createTransport({
    host, port, secure: port === 465,
    auth: { user: env.SMTP_USER.trim(), pass: gmail ? env.SMTP_PASS.replace(/\s+/g, '') : env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  try { await transport.verify(); } finally { transport.close(); }   // connects, logs in, quits: no message
}

async function resendKey(env, fetchImpl) {
  const res = await fetchImpl('https://api.resend.com/domains', {
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY.trim()}` }, signal: AbortSignal.timeout(15000),
  });
  if (res.ok) return;
  // A "sending access" key may not list domains, but answering that proves the key itself is valid.
  let name = '';
  try { name = String((await res.json())?.name || ''); } catch { /* not JSON */ }
  if (name === 'restricted_api_key') return;
  throw Object.assign(new Error('resend'), { code: `HTTP_${res.status}` });
}

export function createFormCheck({ env = process.env, fetchImpl = fetch, login = smtpLogin, now = Date.now, minGapMs = 30000 } = {}) {
  let last = -Infinity;
  return async function formCheck(req) {
    const token = String(env.STUDIO_CHECK_TOKEN || '').trim();
    if (token.length < 32) return notFound();
    const given = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') || '')?.[1] || '';
    if (!timingSafeEqual(digest(given), digest(token))) return notFound();
    const t = now();
    if (t - last < minGapMs) return json(429, { ok: false, error: 'checked moments ago' });
    last = t;
    const mode = deliveryMode(env);
    if (mode === 'none') return json(200, { ok: false, mode, error: 'NO_SETTINGS' });
    try {
      if (mode === 'smtp') await login(env);
      else await resendKey(env, fetchImpl);
      return json(200, { ok: true, mode });
    } catch (e) {
      return json(200, { ok: false, mode, error: errorCode(e) });
    }
  };
}
