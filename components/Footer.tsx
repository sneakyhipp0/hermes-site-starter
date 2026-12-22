import Link from 'next/link';
import { business, callLabel, companyNav, content, emailHref, has, licenseText, phoneHref, smsHref, socialLinks, textLabel } from '@/lib/site';
import { Chat, Phone } from './Icons';
import Logo from './Logo';

export default function Footer() {
  const b = business;
  return (
    <footer className="bg-dark pb-24 text-white/80 sm:pb-0">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          {b.logo ? <div className="inline-block rounded-xl bg-white p-3"><Logo className="h-10 w-auto" /></div> : <Logo light />}
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{content.home.aboutText}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={phoneHref} className="btn-action min-h-[44px] px-5 text-sm"><Phone className="h-4 w-4" /> {b.phone}</a>
            {smsHref && <a href={smsHref} className="btn-ghost-light min-h-[44px] px-5 text-sm"><Chat className="h-4 w-4" /> {textLabel}</a>}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Services</h2>
          <ul className="mt-3 text-sm">
            {content.services.map(s => <li key={s.slug}><Link className="inline-flex min-h-[44px] items-center hover:text-white" href={`/services/${s.slug}`}>{s.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Company</h2>
          <ul className="mt-3 text-sm">
            {companyNav().map(n => <li key={n.href}><Link className="inline-flex min-h-[44px] items-center hover:text-white" href={n.href}>{n.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Service area</h2>
          <p className="mt-4 text-sm leading-relaxed">
            {has('service-areas') && content.areas?.length ? content.areas.map(a => a.name).join(' · ') : b.serviceAreaLabel}
          </p>
          <p className="mt-4 text-sm">{b.hours === '24/7' ? `Open 24/7 · ${callLabel}` : b.hours}</p>
          <p className="mt-2 text-sm"><a className="inline-flex min-h-[44px] items-center break-all underline-offset-2 hover:text-white hover:underline" href={emailHref}>{b.email}</a></p>
          {socialLinks().length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-x-4 text-sm" aria-label="Follow us">
              {socialLinks().map(([label, url]) => <li key={label}><a className="inline-flex min-h-[44px] items-center underline-offset-2 hover:text-white hover:underline" href={url} rel="noopener noreferrer me">{label}</a></li>)}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-2 py-6 text-xs text-white/60 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {b.legalName}{b.since ? ` · Since ${b.since}` : ''}{licenseText ? ` · ${licenseText}` : ''}</p>
          <p>{b.baseCity}, {b.region}</p>
        </div>
      </div>
    </footer>
  );
}
