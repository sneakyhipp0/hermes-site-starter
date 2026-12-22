// Server side of the contact form (app/api/contact/route.ts). Nothing is stored.
//
// Delivery, first one configured wins (set in Vercel > Project > Settings > Environment Variables):
//   1. Resend:  RESEND_API_KEY + FORM_FROM   (one account can serve every client site)
//   2. SMTP:    SMTP_USER + SMTP_PASS        (e.g. a Google Workspace app password; SMTP_HOST/SMTP_PORT optional)
//   3. none:    the route answers 503 and the browser form falls back to a prefilled email/text.
// FORM_TO overrides where requests go (default: content.contact.formInbox).
// FORM_ALLOWED_HOSTS (comma list) adds extra domains the form may be posted from.
// On the owner's own PC (loopback) with no delivery set, it answers "preview" and sends nothing.
import { FIELDS, emailSubject, requestText, validate } from './contact.mjs';

const MAX_BYTES = 20000;
const LOOPBACK = ['127.0.0.1', 'localhost', '[::1]'];
const LIMITS = { need: 120, name: 100, phone: 40, email: 254, area: 80, message: 2000, website: 200 };

const json = (status, body, extra = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
const fail = (status, error, extra) => json(status, { ok: false, error }, extra);
const oneLine = s => String(s).replace(/[\r\n\t]+/g, ' ').trim();

export function deliveryMode(env) {
  if (env.RESEND_API_KEY && env.FORM_FROM) return 'resend';
  if (env.SMTP_USER && env.SMTP_PASS) return 'smtp';
  return 'none';
}

export function buildMessage(v, { siteName, siteHost, from, to }) {
  return {
    from, to,
    subject: oneLine(`${emailSubject(v)} · ${siteName}`),
    text: `New request from the ${siteName} website\n\n${requestText(v, siteHost)}\n`,
    replyTo: v.email ? oneLine(v.email) : undefined,
  };
}

function resendSender(env, fetchImpl) {
  return async msg => {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: msg.from, to: [msg.to], subject: msg.subject, text: msg.text, ...(msg.replyTo ? { reply_to: msg.replyTo } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) { const e = new Error('resend'); e.code = `HTTP ${res.status}`; throw e; }
  };
}

function smtpSender(env) {
  return async msg => {
    const { default: nodemailer } = await import('nodemailer');
    const port = Number(env.SMTP_PORT || 465);
    const host = env.SMTP_HOST || 'smtp.gmail.com';
    const gmail = /(^|\.)gmail\.com$|(^|\.)googlemail\.com$/i.test(host);
    const transport = nodemailer.createTransport({
      host, port, secure: port === 465,
      // Google shows app passwords as "abcd efgh ijkl mnop"; strip those spaces for Gmail only.
      auth: { user: env.SMTP_USER.trim(), pass: gmail ? env.SMTP_PASS.replace(/\s+/g, '') : env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    await transport.sendMail(msg);
  };
}

/** Hosts this site is served on: its own domain (with and without www) plus Vercel's own addresses.
 *  Only these Origins may post the form; forwarded-host headers are never trusted. */
export function allowedHosts(siteHost, env) {
  const hosts = new Set();
  const add = h => { if (h) hosts.add(String(h).replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()); };
  if (siteHost) { add(siteHost); add(siteHost.startsWith('www.') ? siteHost.slice(4) : `www.${siteHost}`); }
  add(env.VERCEL_URL); add(env.VERCEL_BRANCH_URL); add(env.VERCEL_PROJECT_PRODUCTION_URL);
  for (const h of (env.FORM_ALLOWED_HOSTS || '').split(',')) add(h.trim());
  return hosts;
}

const clientKey = req => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';

export function createContactHandler({ needs, inbox, siteName, siteHost, env = process.env, send, fetchImpl = fetch,
  now = Date.now, limit = 5, windowMs = 60000, sendsPerHour = 60, timeoutMs = 5000, onSent }) {
  const mode = deliveryMode(env);
  const to = (env.FORM_TO || inbox || '').trim();
  const rawFrom = (mode === 'resend' ? env.FORM_FROM : env.SMTP_FROM || env.SMTP_USER || '').trim();
  const from = rawFrom.includes('<') ? rawFrom : `"${siteName} website" <${rawFrom}>`;
  let sender = send ?? (mode === 'resend' ? resendSender(env, fetchImpl) : mode === 'smtp' ? smtpSender(env) : null);
  const hosts = allowedHosts(siteHost, env);
  // Per-visitor limit plus a cap on emails per hour (process-local: on serverless hosting each
  // instance counts separately, so these are a brake on floods, not an exact quota).
  const visitors = new Map();
  let sendWindow = 0;
  let sends = 0;

  return async function handleContact(req) {
    const url = new URL(req.url);
    const loopback = LOOPBACK.includes(url.hostname);
    if (mode === 'none' && !loopback) return fail(503, 'Form delivery is not set up yet.');

    let origin;
    try { origin = new URL(req.headers.get('origin') || ''); } catch { return fail(403, 'Origin not allowed.'); }
    if (origin.origin !== req.headers.get('origin')) return fail(403, 'Origin not allowed.');
    if (loopback) {
      if (!LOOPBACK.includes(origin.hostname) || origin.protocol !== url.protocol || origin.port !== url.port) return fail(403, 'Origin not allowed.');
    } else {
      // Same-site only: the browser's Origin must be one of this site's own addresses.
      if (origin.protocol !== 'https:' || !hosts.has(origin.host.toLowerCase())) return fail(403, 'Origin not allowed.');
    }

    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415, 'Expected JSON.');
    const time = now();
    if (visitors.size > 5000) for (const [k, v] of visitors) if (time - v.start >= windowMs) visitors.delete(k);
    const key = clientKey(req);
    const seen = visitors.get(key);
    const slot = seen && time - seen.start < windowMs && time >= seen.start ? seen : { start: time, count: 0 };
    slot.count++;
    visitors.set(key, slot);
    if (slot.count > limit) return fail(429, 'Please wait a minute before trying again.', { 'Retry-After': String(Math.ceil(windowMs / 1000)) });
    const declared = req.headers.get('content-length');
    if (declared && (!/^\d+$/.test(declared) || Number(declared) > MAX_BYTES)) return fail(413, 'Request too large.');
    if (!req.body) return fail(400, 'Missing request body.');

    const reader = req.body.getReader();
    let timer;
    let body;
    try {
      const read = async () => {
        const chunks = []; let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > MAX_BYTES) throw new Error('size');
          chunks.push(value);
        }
        const bytes = new Uint8Array(size); let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      };
      const text = await Promise.race([read(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), timeoutMs); })]);
      try { body = JSON.parse(text); } catch { return fail(400, 'Invalid JSON.'); }
    } catch (error) {
      void reader.cancel().catch(() => {});
      return fail(error.message === 'size' ? 413 : error.message === 'timeout' ? 408 : 400, 'Unable to read request.');
    } finally { clearTimeout(timer); }

    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(422, 'Expected an object.');
    if (Object.keys(body).some(k => !Object.hasOwn(LIMITS, k))) return fail(422, 'Unexpected field.');
    for (const [key, max] of Object.entries(LIMITS)) {
      if (body[key] !== undefined && (typeof body[key] !== 'string' || body[key].length > max)) return fail(422, 'Invalid field.');
    }
    // Spam trap: a hidden field people never see or fill.
    if (body.website) return json(200, { ok: true, mode: 'sent' });
    const r = validate(Object.fromEntries(FIELDS.map(k => [k, body[k]])), needs);
    if (!r.ok) return json(422, { ok: false, error: 'Check the form.', errors: r.errors });

    if (mode === 'none') return json(200, { ok: true, mode: 'preview' });
    if (!to) return fail(503, 'No inbox is set for form requests.');

    if (!sendWindow || time - sendWindow >= 3600000 || time < sendWindow) { sendWindow = time; sends = 0; }
    if (++sends > sendsPerHour) return fail(429, 'The form is busy. Please call or text instead.');
    try {
      await sender(buildMessage(r.value, { siteName, siteHost, from, to }));
    } catch (error) {
      // Log the failure type only; never the visitor's details or credentials.
      console.error('contact: delivery failed', mode, error?.code || error?.name || 'error', error?.responseCode ?? '');
      return fail(502, 'Delivery failed.');
    }
    // A real send (never the spam trap or a preview): let the site count it, e.g. as a "Form sent" analytics event.
    if (onSent) { try { await onSent(req); } catch { /* counting never fails the request */ } }
    return json(200, { ok: true, mode: 'sent' });
  };
}
