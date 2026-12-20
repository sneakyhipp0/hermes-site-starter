import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero, ReviewCard } from '@/components/Blocks';
import { Arrow } from '@/components/Icons';
import { business, content, has, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/reviews', {
  title: 'Customer Reviews',
  description: `What customers say about ${business.name}.`,
  alternates: { canonical: '/reviews' },
});

export default function Reviews() {
  if (!has('reviews')) notFound();
  const sources = [...new Set((content.reviews ?? []).map(r => r.source))];
  return (
    <>
      <PageHero eyebrow="Reviews" title="What customers say"
        intro={`Reviews from ${sources.join(', ')}.`} />
      <section className="pb-16">
        <div className="wrap">
          <div className="columns-1 gap-6 md:columns-2 lg:columns-3 [&>*]:mb-6 [&>*]:break-inside-avoid">
            {(content.reviews ?? []).map(r => <ReviewCard key={r.name + r.text.slice(0, 12)} r={r} />)}
          </div>
          {business.googleReviewsUrl && (
            <a href={business.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4">
              See {business.name} on Google <Arrow />
            </a>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
