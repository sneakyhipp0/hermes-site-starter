import Link from 'next/link';
import { CtaBand, ReviewCard, ServiceCard, featuredReviews } from '@/components/Blocks';
import Hero from '@/components/Hero';
import { Arrow, Check, Clock, Phone, Pin, Shield, Tag } from '@/components/Icons';
import { activeSpecials, business, content, has, look } from '@/lib/site';

const PROMISE_ICONS = [Phone, Clock, Shield, Check];

export default function Home() {
  const quote = featuredReviews(1)[0];
  const reviews = featuredReviews(3);
  const specials = activeSpecials();
  return (
    <>
      <Hero quote={quote} />

      {/* PROMISES */}
      <section className={`border-y border-dark/5 bg-paper ${quote && look.hero === 'split' ? 'pt-10' : ''}`}>
        <div className="wrap grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {content.promises.map((p, i) => {
            const Icon = PROMISE_ICONS[i % PROMISE_ICONS.length];
            return (
              <div key={p.title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-brand"><Icon /></span>
                <div>
                  <h2 className="text-base font-bold">{p.title}</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink/70">{p.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SPECIALS (block) */}
      {specials.length > 0 && (
        <section className="bg-paper pb-4 pt-12">
          <div className="wrap">
            <Link href="/specials" className="card group flex flex-col gap-3 p-6 transition-shadow hover:shadow-lg sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-action/10 text-action"><Tag /></span>
                <span>
                  <span className="block text-lg font-bold text-dark">{specials[0].title}</span>
                  {specials.length > 1 && <span className="text-[15px] text-ink/70">and {specials.length - 1} more special{specials.length > 2 ? 's' : ''}</span>}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand">See specials <Arrow /></span>
            </Link>
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="sec-alt py-16 sm:py-20">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">What we do</p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Services</h2>
            </div>
            <Link href="/services" className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-brand hover:underline">All services <Arrow /></Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {content.services.slice(0, 6).map(s => <ServiceCard key={s.slug} s={s} />)}
          </div>
        </div>
      </section>

      {/* ABOUT TEASER */}
      <section className="py-16 sm:py-24">
        <div className="wrap max-w-3xl">
          <p className="eyebrow">About us</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">{content.home.aboutTitle}</h2>
          <p className="mt-5 text-lg leading-relaxed text-ink/85">{content.home.aboutText}</p>
          <Link href="/about" className="btn-ghost mt-6">More about {business.name} <Arrow /></Link>
        </div>
      </section>

      {/* REVIEWS (block) */}
      {reviews.length > 0 && (
        <section className="bg-dark py-16 text-white sm:py-20">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Reviews</p>
                <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">What customers say</h2>
              </div>
              <Link href="/reviews" className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-white hover:underline">Read all reviews <Arrow /></Link>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {reviews.map(r => <ReviewCard key={r.name + r.text.slice(0, 12)} r={r} dark />)}
            </div>
          </div>
        </section>
      )}

      {/* BRANDS + AREA (blocks) */}
      {(has('brands') || has('service-areas')) && (
        <section className="py-16 sm:py-20">
          <div className={`wrap grid gap-12 ${has('brands') && has('service-areas') ? 'lg:grid-cols-2' : ''}`}>
            {has('brands') && (
              <div>
                <p className="eyebrow">Brands</p>
                <h2 className="mt-2 text-3xl font-extrabold">Brands we service</h2>
                <ul className="mt-6 flex flex-wrap gap-3">
                  {(content.brands ?? []).map(x => (
                    <li key={x.name} className="rounded-xl border border-dark/10 bg-paper px-5 py-3 font-display text-lg font-bold text-dark">{x.name}</li>
                  ))}
                </ul>
                <Link href="/brands" className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-brand hover:underline">About the brands <Arrow /></Link>
              </div>
            )}
            {has('service-areas') && (
              <div>
                <p className="eyebrow">Service area</p>
                <h2 className="mt-2 text-3xl font-extrabold">{business.serviceAreaLabel}</h2>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {(content.areas ?? []).map(a => (
                    <li key={a.slug}>
                      <Link href={`/service-areas/${a.slug}`} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-soft px-4 text-[15px] font-medium text-dark hover:text-brand"><Pin className="h-4 w-4 text-brand" /> {a.name}</Link>
                    </li>
                  ))}
                </ul>
                <Link href="/service-areas" className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-brand hover:underline">See the service area <Arrow /></Link>
              </div>
            )}
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
