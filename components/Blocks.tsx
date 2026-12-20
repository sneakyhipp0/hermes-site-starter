import Image from 'next/image';
import Link from 'next/link';
import { business, callLabel, content, has, look, phoneHref, Reach, smsHref, textLabel } from '@/lib/site';
import type { Review, Service } from '@/lib/types';
import { Arrow, Chat, Phone, Stars, Wrench } from './Icons';

/** next/image, with SVGs passed through untouched. */
export function Photo(props: { src: string; alt: string; sizes: string; className?: string; priority?: boolean }) {
  return <Image {...props} fill unoptimized={props.src.endsWith('.svg')} />;
}

export function ServiceCard({ s }: { s: Service }) {
  return (
    <Link href={`/services/${s.slug}`} className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      {s.image ? (
        <div className="relative aspect-[4/3] overflow-hidden bg-mist">
          <Photo src={s.image} alt={s.imageAlt ?? ''} sizes="(min-width:1024px) 22rem, (min-width:640px) 45vw, 92vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        </div>
      ) : (
        <div className="flex items-center gap-3 border-b border-dark/5 bg-soft px-5 py-4 text-brand">
          <Wrench className="h-6 w-6" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold">{s.name}</h3>
        <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink/75">{s.short}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          Learn more <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export function ReviewCard({ r, dark = false }: { r: Review; dark?: boolean }) {
  return (
    <figure className={`flex h-full flex-col rounded-2xl p-6 ${dark ? 'bg-white/[0.06] ring-1 ring-white/10' : 'card'}`}>
      {/* Stars only when the review source showed them. */}
      {r.stars ? <Stars count={r.stars} /> : null}
      <blockquote className={`${r.stars ? 'mt-3' : ''} flex-1 text-[15px] leading-relaxed ${dark ? 'text-white/90' : 'text-ink/85'}`}>
        &ldquo;{r.text}&rdquo;
      </blockquote>
      <figcaption className={`mt-4 text-sm ${dark ? 'text-white/70' : 'text-ink/70'}`}>
        <span className={`font-semibold ${dark ? 'text-white' : 'text-dark'}`}>{r.name}</span>
        {r.date ? ` · ${r.date}` : ''} · {r.source} review
      </figcaption>
    </figure>
  );
}

export function featuredReviews(n: number): Review[] {
  if (!has('reviews')) return [];
  const all = content.reviews ?? [];
  const long = all.filter(r => r.text.length > 90);
  return (long.length >= n ? long : all).slice(0, n);
}

export function CallButtons({ light = false, center = false }: { light?: boolean; center?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-3 ${center ? 'justify-center' : ''}`}>
      <a href={phoneHref} className="btn-action"><Phone /> Call {business.phone}</a>
      {smsHref && <a href={smsHref} className={light ? 'btn-ghost-light' : 'btn-ghost'}><Chat /> {textLabel}</a>}
    </div>
  );
}

export function CtaBand({ title, body }: { title?: string; body?: string }) {
  return (
    <section className="bg-gradient-to-br from-brand via-brand to-dark text-white">
      <div className="wrap flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{title ?? `Need help? ${callLabel}.`}</h2>
          <p className="mt-3 text-lg text-white/85">{body ?? `${Reach} ${business.name}${business.freeEstimates ? '. Estimates are free.' : ', or send a request online.'}`}</p>
        </div>
        <CallButtons light />
      </div>
    </section>
  );
}

export function PageHero({ eyebrow, title, intro, image, imageAlt, children }: {
  eyebrow: string; title: string; intro: string; image?: string | null; imageAlt?: string; children?: React.ReactNode;
}) {
  // Page headings follow the home hero: dark for the photo hero, brand color for the band.
  const tone = look.hero === 'photo' ? 'bg-dark text-white' : look.hero === 'band' ? 'bg-brand text-white' : null;
  return (
    <section className={tone ? `${tone} mb-10 sm:mb-14` : 'bg-gradient-to-b from-soft to-paper'}>
      <div className={`wrap grid gap-10 py-12 sm:py-16 ${image ? 'lg:grid-cols-[1.1fr_0.9fr] lg:items-center' : ''}`}>
        <div className="max-w-2xl">
          <p className={tone ? 'text-xs font-bold uppercase tracking-[0.18em] text-white/85' : 'eyebrow'}>{eyebrow}</p>
          <h1 className={`mt-3 text-4xl font-extrabold leading-[1.08] sm:text-5xl ${tone ? 'text-white' : ''}`}>{title}</h1>
          <p className={`mt-5 text-lg leading-relaxed ${tone ? 'text-white/85' : 'text-ink/80'}`}>{intro}</p>
          <div className="mt-7">{children ?? <CallButtons light={!!tone} />}</div>
        </div>
        {image && (
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card ring-1 ring-dark/5">
            <Photo src={image} alt={imageAlt ?? ''} priority sizes="(min-width:1024px) 34rem, 92vw" className="object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}

export function CheckList({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <ul className={`space-y-3 ${className}`}>
      {items.map(t => (
        <li key={t} className="flex gap-3 text-[17px] leading-relaxed text-ink/85">
          <svg viewBox="0 0 24 24" className="mt-1 h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
          {t}
        </li>
      ))}
    </ul>
  );
}
