import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero, Photo } from '@/components/Blocks';
import { business, content, has, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/gallery', {
  title: 'Our Work',
  description: `Photos of recent jobs by ${business.name}.`,
  alternates: { canonical: '/gallery' },
});

export default function Gallery() {
  if (!has('gallery')) notFound();
  return (
    <>
      <PageHero eyebrow="Our work" title="Recent jobs" intro={`A look at real work by ${business.name}.`} />
      <section className="pb-20">
        <ul className="wrap grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(content.gallery ?? []).map(g => (
            <li key={g.src}>
              <figure className="card overflow-hidden">
                <div className="relative aspect-[4/3] bg-mist">
                  <Photo src={g.src} alt={g.alt} sizes="(min-width:1024px) 24rem, (min-width:640px) 45vw, 92vw" className="object-cover" />
                </div>
                {g.caption && <figcaption className="p-4 text-[15px] text-ink/80">{g.caption}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
