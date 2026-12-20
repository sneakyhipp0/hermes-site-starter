import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { business, content, has, Reach, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/faq', {
  title: 'Frequently Asked Questions',
  description: `Answers to common questions about ${business.name}.`,
  alternates: { canonical: '/faq' },
});

export default function Faq() {
  if (!has('faq')) notFound();
  const faq = content.faq ?? [];
  const schema = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <PageHero eyebrow="FAQ" title="Frequently asked questions" intro={`Don't see your question? ${Reach} us.`} />
      <section className="pb-20">
        <div className="wrap max-w-3xl space-y-3">
          {faq.map(f => (
            <details key={f.q} className="card group p-0 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 px-6 py-4 text-lg font-bold text-dark">
                {f.q}
                <span aria-hidden className="text-2xl text-brand transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="px-6 pb-6 text-[17px] leading-relaxed text-ink/85">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
