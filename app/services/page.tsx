import type { Metadata } from 'next';
import { CtaBand, PageHero, ServiceCard } from '@/components/Blocks';
import { business, content, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/services', {
  title: 'Services',
  description: `${content.services.map(s => s.name).join(', ')} from ${business.name}, serving ${business.serviceAreaLabel}. Call ${business.phone}.`,
  alternates: { canonical: '/services' },
});

export default function Services() {
  return (
    <>
      <PageHero eyebrow="Services" title={`Services from ${business.name}`}
        intro={`Everything we do, across ${business.serviceAreaLabel}.`} />
      <section className="pb-20">
        <div className="wrap grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {content.services.map(s => <ServiceCard key={s.slug} s={s} />)}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
