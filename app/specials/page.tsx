import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CallButtons, CtaBand, PageHero } from '@/components/Blocks';
import { Tag } from '@/components/Icons';
import { activeSpecials, business, has, reach, withSeo } from '@/lib/site';

export const revalidate = 3600;

export const metadata: Metadata = withSeo('/specials', {
  title: 'Specials',
  description: `Current offers from ${business.name}.`,
  alternates: { canonical: '/specials' },
});

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Each special hides itself after its end date (pages rebuild hourly).
export default function Specials() {
  const list = activeSpecials();
  if (!has('specials') || list.length === 0) notFound();
  return (
    <>
      <PageHero eyebrow="Specials" title="Current specials" intro={`Mention the offer when you ${reach}.`} />
      <section className="pb-20">
        <ul className="wrap grid gap-6 md:grid-cols-2">
          {list.map(s => (
            <li key={s.title} className="card flex flex-col p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-action/10 text-action"><Tag /></span>
              <h2 className="mt-4 text-2xl font-extrabold">{s.title}</h2>
              {s.body && <p className="mt-2 flex-1 text-[16px] leading-relaxed text-ink/80">{s.body}</p>}
              <p className="mt-4 text-sm font-semibold text-dark">Ends {fmt(s.ends)}</p>
              {s.terms && <p className="mt-1 text-sm text-ink/70">{s.terms}</p>}
            </li>
          ))}
        </ul>
        <div className="wrap mt-8"><CallButtons /></div>
      </section>
      <CtaBand />
    </>
  );
}
