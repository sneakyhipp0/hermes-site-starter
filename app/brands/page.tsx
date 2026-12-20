import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { business, content, has, Reach, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/brands', {
  title: 'Brands We Service',
  description: `${business.name} works on ${(content.brands ?? []).map(b => b.name).join(', ')}.`,
  alternates: { canonical: '/brands' },
});

export default function Brands() {
  if (!has('brands')) notFound();
  return (
    <>
      <PageHero eyebrow="Brands" title="The brands we service" intro="Brands we work on." />
      <section className="pb-20">
        <div className="wrap grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(content.brands ?? []).map(b => (
            <article key={b.name} className="card p-6">
              <h2 className="text-2xl font-extrabold">{b.name}</h2>
              {b.note && <p className="mt-2 text-[16px] leading-relaxed text-ink/75">{b.note}</p>}
            </article>
          ))}
          <article className="rounded-2xl border-2 border-dashed border-dark/15 p-6">
            <h2 className="text-2xl font-extrabold">Something else?</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-ink/75">{Reach} with the brand and model, and we&rsquo;ll tell you whether we can help.</p>
          </article>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
