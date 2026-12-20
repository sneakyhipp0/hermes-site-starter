import { CallButtons, Photo } from '@/components/Blocks';
import { Check, Phone, Stars } from '@/components/Icons';
import { business, callLabel, content, look, phoneHref } from '@/lib/site';
import type { Review } from '@/lib/types';

// The home page hero, in the style set by theme.look.hero:
//   split    – headline left, photo (or a call panel) right, a review card overlapping
//   photo    – full-width photo darkened behind white text (dark color when there is no photo)
//   centered – centred headline, wide photo underneath
//   band     – brand-colored band, call card on the right

const h = content.home;
const hoursLine = business.hours === '24/7' ? 'Day or night' : business.hours;

function Badge({ light = false }: { light?: boolean }) {
  if (!h.badge) return null;
  return (
    <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${light ? 'bg-dark/25 text-white ring-1 ring-white/25' : 'bg-paper text-dark shadow-card ring-1 ring-dark/5'}`}>
      <span className={`h-2 w-2 rounded-full ${light ? 'bg-highlight' : 'bg-action'}`} aria-hidden /> {h.badge}
    </p>
  );
}

function Headline({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <h1 className={`mt-5 text-[2.6rem] font-extrabold leading-[1.04] sm:text-6xl ${light ? 'text-white' : ''} ${className}`}>
      {h.headline}
      {h.headlineAccent && <> <span className={light ? 'text-white underline decoration-highlight decoration-4 underline-offset-[0.18em]' : 'text-brand'}>{h.headlineAccent}</span></>}
    </h1>
  );
}

function Highlights({ light = false, center = false }: { light?: boolean; center?: boolean }) {
  if (!h.highlights.length) return null;
  return (
    <ul className={`mt-8 text-[15px] ${light ? 'text-white/85' : 'text-ink/80'} ${center
      ? 'flex flex-wrap justify-center gap-x-6 gap-y-2.5'
      : 'grid max-w-xl grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2'}`}>
      {h.highlights.map(t => <li key={t} className="flex items-center gap-2"><Check className={`h-5 w-5 shrink-0 ${light ? 'text-white' : 'text-brand'}`} /> {t}</li>)}
    </ul>
  );
}

/** Big phone number panel: holds the photo's place until the owner sends real photos. */
function CallPanel({ onBrand = false }: { onBrand?: boolean }) {
  return (
    <div className={`rounded-3xl p-8 sm:p-10 ${onBrand ? 'bg-white text-ink shadow-2xl shadow-dark/30' : 'bg-dark text-white shadow-2xl shadow-dark/20'}`}>
      <p className={`text-sm font-semibold uppercase tracking-[0.18em] ${onBrand ? 'text-brand' : 'text-white/70'}`}>{hoursLine}</p>
      <a href={phoneHref} className={`mt-3 flex min-h-[48px] items-center font-display text-4xl font-extrabold hover:underline sm:text-5xl ${onBrand ? 'text-dark' : 'text-white'}`}>{business.phone}</a>
      <p className={`mt-4 ${onBrand ? 'text-ink/70' : 'text-white/80'}`}>{business.serviceAreaLabel}</p>
      <a href={phoneHref} className="btn-action mt-8"><Phone /> {callLabel}</a>
    </div>
  );
}

function Quote({ quote, className = '' }: { quote: Review; className?: string }) {
  return (
    <figure className={`card p-5 ${className}`}>
      {quote.stars ? <Stars count={quote.stars} /> : null}
      <blockquote className="mt-2 line-clamp-4 text-[15px] leading-snug text-ink/85">&ldquo;{quote.text}&rdquo;</blockquote>
      <figcaption className="mt-2 text-sm text-ink/70"><span className="font-semibold text-dark">{quote.name}</span> · {quote.source} review</figcaption>
    </figure>
  );
}

export default function Hero({ quote }: { quote?: Review }) {
  if (look.hero === 'photo') {
    return (
      <section className="relative overflow-hidden bg-dark text-white">
        {h.image ? (
          <>
            <Photo src={h.image} alt={h.imageAlt ?? ''} priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-dark/[0.78]" aria-hidden />
          </>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(var(--c-brand)/0.55),transparent_60%)]" aria-hidden />
        )}
        <div className="wrap relative grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <Badge light />
            <Headline light />
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">{h.intro}</p>
            <div className="mt-8"><CallButtons light /></div>
            <Highlights light />
          </div>
          {quote && <Quote quote={quote} className="lg:mb-2" />}
        </div>
      </section>
    );
  }

  if (look.hero === 'centered') {
    return (
      <section className="bg-gradient-to-b from-soft via-paper to-paper">
        <div className="wrap pb-16 pt-12 text-center sm:pt-16 lg:pb-20">
          <div className="mx-auto max-w-3xl">
            <Badge />
            <Headline />
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink/80">{h.intro}</p>
            <div className="mt-8"><CallButtons center /></div>
            <Highlights center />
          </div>
          {h.image && (
            <div className="relative mx-auto mt-12 aspect-[16/9] max-w-5xl overflow-hidden rounded-3xl shadow-2xl shadow-dark/20 ring-1 ring-dark/10 sm:aspect-[16/7]">
              <Photo src={h.image} alt={h.imageAlt ?? ''} priority sizes="(min-width:1024px) 64rem, 92vw" className="object-cover" />
            </div>
          )}
          {quote && <Quote quote={quote} className="mx-auto mt-10 max-w-xl text-left" />}
        </div>
      </section>
    );
  }

  if (look.hero === 'band') {
    return (
      <section className="bg-brand text-white">
        <div className="wrap grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <Badge light />
            <Headline light />
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">{h.intro}</p>
            <div className="mt-8"><CallButtons light /></div>
            <Highlights light />
          </div>
          {h.image ? (
            <div className="relative aspect-[5/4] overflow-hidden rounded-3xl shadow-2xl shadow-dark/30 ring-1 ring-white/20">
              <Photo src={h.image} alt={h.imageAlt ?? ''} priority sizes="(min-width:1024px) 36rem, 92vw" className="object-cover" />
            </div>
          ) : <CallPanel onBrand />}
        </div>
      </section>
    );
  }

  // split (default)
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-soft via-paper to-paper">
      <div className="wrap grid gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pb-24">
        <div>
          <Badge />
          <Headline />
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/80">{h.intro}</p>
          <div className="mt-8"><CallButtons /></div>
          <Highlights />
        </div>
        <div className="relative">
          {h.image ? (
            <div className="relative aspect-[5/4] overflow-hidden rounded-3xl shadow-2xl shadow-dark/20 ring-1 ring-dark/10">
              <Photo src={h.image} alt={h.imageAlt ?? ''} priority sizes="(min-width:1024px) 36rem, 92vw" className="object-cover" />
            </div>
          ) : <CallPanel />}
          {/* Over the photo's corner; below the call panel (whose text it would cover) when there is no photo. */}
          {quote && <Quote quote={quote} className={h.image
            ? 'relative mx-3 -mt-10 sm:absolute sm:-bottom-8 sm:right-6 sm:mx-0 sm:mt-0 sm:w-[21rem]'
            : 'relative mx-3 -mt-8 sm:ml-auto sm:mr-6 sm:w-[21rem]'} />}
        </div>
      </div>
    </section>
  );
}
