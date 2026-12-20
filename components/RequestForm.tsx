'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { emailHref, requestText, smsHref, validate, type Request } from '@/lib/contact.mjs';
import { Chat, Mail } from './Icons';

type Props = {
  needs: { label: string; urgent?: boolean }[];
  inbox: string; phone: string; phoneHref: string; smsNumber: string | null; siteHost: string; textLabel: string; freeEstimates?: boolean;
};
type Result = { kind: 'sent' } | { kind: 'fallback'; reason: 'preview' | 'offline'; value: Request };

const empty: Request = { need: '', name: '', phone: '', email: '', area: '', message: '' };

export default function RequestForm({ needs, inbox, phone, phoneHref, smsNumber, siteHost, textLabel, freeEstimates }: Props) {
  const id = useId();
  const labels = needs.map(n => n.label);
  const [v, setV] = useState<Request>(empty);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof Request, string>>>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  // Move focus only after the new content has rendered.
  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget === 'result') resultHeading.current?.focus();
    else document.getElementById(focusTarget)?.focus();
    setFocusTarget(null);
  }, [focusTarget, result, errors]);
  const set = (k: keyof Request) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV(s => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const r = validate(v, labels);
    setErrors(r.errors);
    if (!r.ok) { setFocusTarget(`${id}-${Object.keys(r.errors)[0]}`); return; }
    setSending(true);
    let next: Result;
    try {
      const res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...r.value, website }), signal: AbortSignal.timeout(20000),
      });
      const data = await res.json().catch(() => ({}));
      next = res.ok && data.mode === 'sent' ? { kind: 'sent' }
        : { kind: 'fallback', reason: res.ok && data.mode === 'preview' ? 'preview' : 'offline', value: r.value };
    } catch {
      next = { kind: 'fallback', reason: 'offline', value: r.value };
    }
    setSending(false);
    setResult(next);
    setFocusTarget('result');
  }

  const field = 'mt-1.5 block w-full min-h-[48px] rounded-xl border border-dark/15 bg-white px-4 text-[16px] text-ink shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30';
  const label = 'text-sm font-semibold text-dark';
  const err = (k: keyof Request) => errors[k] && <p id={`${id}-${k}-err`} className="mt-1 text-sm text-action">{errors[k]}</p>;
  const aria = (k: keyof Request) => ({ id: `${id}-${k}`, 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `${id}-${k}-err` : undefined });
  const urgent = needs.find(n => n.label === v.need)?.urgent;

  if (result?.kind === 'sent') {
    return (
      <div className="card p-6 sm:p-8" aria-live="polite">
        <h2 ref={resultHeading} tabIndex={-1} className="text-2xl font-extrabold focus:outline-none">Thanks, your request was sent</h2>
        <p className="mt-2 text-ink/75">We&rsquo;ll get back to you at the number you gave. If it&rsquo;s urgent, call <a className="font-semibold text-brand underline" href={phoneHref}>{phone}</a>.</p>
      </div>
    );
  }

  if (result?.kind === 'fallback') {
    return (
      <div className="card p-6 sm:p-8" aria-live="polite">
        <h2 ref={resultHeading} tabIndex={-1} className="text-2xl font-extrabold focus:outline-none">Almost done: send it to us</h2>
        <p className="mt-2 text-ink/75">
          {result.reason === 'preview' ? 'Preview mode: the form is not connected to an inbox yet, so nothing was sent. ' : ''}
          Your request is ready. {smsNumber ? 'Choose email or text below' : 'Use the email button below'}; it opens in your own app with everything filled in, then just press send.
        </p>
        <pre className="mt-5 whitespace-pre-wrap rounded-xl bg-mist p-4 font-sans text-[15px] text-ink/85">{requestText(result.value, siteHost)}</pre>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={emailHref(inbox, result.value, siteHost)} className="btn-action"><Mail /> Send by email</a>
          {smsNumber && <a href={smsHref(smsNumber, result.value, siteHost)} className="btn-ghost"><Chat /> {textLabel}</a>}
        </div>
        <p className="mt-4 text-sm text-ink/70">If nothing opens, email the details above to <span className="font-semibold">{inbox}</span> or call {phone}.</p>
        <button type="button" onClick={() => { setResult(null); setFocusTarget(`${id}-need`); }} className="mt-4 min-h-[44px] text-sm font-semibold text-brand hover:underline">Edit details</button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="card relative space-y-5 p-6 sm:p-8" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-2xl font-extrabold">{freeEstimates ? 'Request service or a free estimate' : 'Request service'}</h2>
      <div>
        <label htmlFor={`${id}-need`} className={label}>What do you need?</label>
        <select {...aria('need')} className={field} value={v.need} onChange={set('need')}>
          <option value="">Choose one…</option>
          {labels.map(n => <option key={n}>{n}</option>)}
        </select>
        {err('need')}
        {urgent && (
          <p className="mt-2 rounded-lg bg-action/10 px-3 py-2 text-sm font-medium text-ink">For the fastest help, call <a className="font-semibold text-action underline" href={phoneHref}>{phone}</a> now.</p>
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={label}>Your name</label>
          <input {...aria('name')} className={field} autoComplete="name" value={v.name} onChange={set('name')} />
          {err('name')}
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={label}>Phone</label>
          <input {...aria('phone')} className={field} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={set('phone')} />
          {err('phone')}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-email`} className={label}>Email <span className="font-normal text-ink/70">(optional)</span></label>
          <input {...aria('email')} className={field} type="email" autoComplete="email" value={v.email} onChange={set('email')} />
          {err('email')}
        </div>
        <div>
          <label htmlFor={`${id}-area`} className={label}>City or ZIP code</label>
          <input {...aria('area')} className={field} autoComplete="postal-code" value={v.area} onChange={set('area')} />
          {err('area')}
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-message`} className={label}>Details <span className="font-normal text-ink/70">(optional)</span></label>
        <textarea {...aria('message')} rows={4} className={`${field} py-3`} value={v.message} onChange={set('message')}
          placeholder="What's happening, and the best time to reach you" />
      </div>
      {/* Spam trap: hidden from people and screen readers. */}
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 -z-10 opacity-0">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} tabIndex={-1} autoComplete="off" className="h-12 w-48" value={website} onChange={e => setWebsite(e.target.value)} />
      </div>
      <button type="submit" disabled={sending} className="btn-action w-full disabled:opacity-60 sm:w-auto">{sending ? 'Sending…' : 'Send request'}</button>
    </form>
  );
}
