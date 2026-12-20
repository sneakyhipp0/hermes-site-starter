import type { Metadata } from 'next';
import RequestForm from '@/components/RequestForm';
import { Chat, Clock, Mail, Phone, Pin } from '@/components/Icons';
import { business, content, emailHref, phoneHref, Reach, smsHref, textLabel, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/contact', {
  title: business.freeEstimates ? 'Contact & Free Estimates' : 'Contact',
  description: `${Reach} ${business.name} at ${business.phone}, or send a ${business.freeEstimates ? 'request for a free estimate' : 'service request'}. Serving ${business.serviceAreaLabel}.`,
  alternates: { canonical: '/contact' },
});

export default function Contact() {
  const b = business;
  const card = 'card flex min-h-[64px] items-center gap-4 p-4 hover:shadow-lg';
  return (
    <section className="bg-gradient-to-b from-soft to-paper">
      <div className="wrap grid gap-10 py-12 sm:py-16 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="eyebrow">Contact</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] sm:text-5xl">{`${Reach} us`}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink/80">{content.contact.intro}</p>
          <div className="mt-7 space-y-3">
            <a href={phoneHref} className={card}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-action text-white"><Phone /></span>
              <span><span className="block text-sm text-ink/70">Call</span><span className="text-xl font-bold text-dark">{b.phone}</span></span>
            </a>
            {smsHref && (
              <a href={smsHref} className={card}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white"><Chat /></span>
                <span><span className="block text-sm text-ink/70">{textLabel}</span><span className="text-xl font-bold text-dark">{b.phone}</span></span>
              </a>
            )}
            <a href={emailHref} className={card}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-dark text-white"><Mail /></span>
              <span className="min-w-0"><span className="block text-sm text-ink/70">Email</span><span className="block break-all text-lg font-bold text-dark sm:text-xl">{b.email}</span></span>
            </a>
          </div>
          <ul className="mt-8 space-y-3 text-[16px] text-ink/80">
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-brand" /> {b.hours === '24/7' ? 'Open 24 hours, 7 days a week' : b.hours}</li>
            <li className="flex gap-3"><Pin className="h-5 w-5 shrink-0 text-brand" /> Based in {b.baseCity} · serving {b.serviceAreaLabel}</li>
          </ul>
        </div>
        <RequestForm needs={content.contact.needs} inbox={content.contact.formInbox} phone={b.phone} phoneHref={phoneHref}
          smsNumber={smsHref ? b.phoneE164 : null} siteHost={new URL(b.url).host} textLabel={textLabel} freeEstimates={!!b.freeEstimates} />
      </div>
    </section>
  );
}
