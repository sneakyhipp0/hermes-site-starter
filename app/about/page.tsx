import type { Metadata } from 'next';
import { CheckList, CtaBand, PageHero, Photo } from '@/components/Blocks';
import { business, content, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/about', {
  title: `About ${business.name}`,
  description: content.about.intro,
  alternates: { canonical: '/about' },
});

export default function About() {
  const a = content.about;
  const images = a.images ?? [];
  return (
    <>
      <PageHero eyebrow="About" title={a.title} intro={a.intro} image={images[0]?.src} imageAlt={images[0]?.alt} />
      <section className="py-14 sm:py-20">
        <div className={`wrap grid gap-12 ${images.length > 1 ? 'lg:grid-cols-[1.1fr_0.9fr]' : ''}`}>
          <div className="prose-site max-w-2xl text-lg">
            {(a.paragraphs ?? []).map(p => <p key={p.slice(0, 24)}>{p}</p>)}
            {a.facts && a.facts.length > 0 && <CheckList items={a.facts} className="mt-8" />}
          </div>
          {images.length > 1 && (
            <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {images.slice(1).map(img => (
                <div key={img.src} className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card">
                  <Photo src={img.src} alt={img.alt} sizes="(min-width:1024px) 28rem, 45vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
