import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CallButtons, CheckList, CtaBand, PageHero } from '@/components/Blocks';
import { Arrow } from '@/components/Icons';
import { business, content, has, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/financing', {
  title: 'Financing',
  description: `Financing options from ${business.name}.`,
  alternates: { canonical: '/financing' },
});

// Only what the owner confirmed: no rates, terms or approval claims unless they are in the content.
export default function Financing() {
  if (!has('financing') || !content.financing) notFound();
  const f = content.financing;
  return (
    <>
      <PageHero eyebrow="Financing" title="Financing available" intro={f.intro}>
        {f.applyUrl
          ? <div className="flex flex-wrap gap-3"><a href={f.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-action">Apply for financing <Arrow /></a></div>
          : <CallButtons />}
      </PageHero>
      {f.points && f.points.length > 0 && (
        <section className="pb-20">
          <div className="wrap max-w-3xl"><CheckList items={f.points} /></div>
        </section>
      )}
      <CtaBand />
    </>
  );
}
