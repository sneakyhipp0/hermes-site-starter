import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { Arrow } from '@/components/Icons';
import { business, fmtDate, has, publishedPosts, withSeo } from '@/lib/site';

export const revalidate = 3600;

export const metadata: Metadata = withSeo('/blog', {
  title: 'Tips and news',
  description: `Seasonal tips and news from ${business.name}.`,
  alternates: { canonical: '/blog' },
});

// Posts with a date still to come stay hidden until that day (pages rebuild hourly).
export default function Blog() {
  const posts = publishedPosts();
  if (!has('blog') || posts.length === 0) notFound();
  return (
    <>
      <PageHero eyebrow="Tips and news" title={`Tips from ${business.name}`} intro="Seasonal advice and news for homeowners." />
      <section className="pb-20">
        <ul className="wrap grid gap-6 md:grid-cols-2">
          {posts.map(p => (
            <li key={p.slug} className="card flex flex-col p-6">
              <p className="text-sm font-semibold text-ink/70">{fmtDate(p.date)}</p>
              <h2 className="mt-2 text-2xl font-extrabold"><Link href={`/blog/${p.slug}`} className="hover:underline">{p.title}</Link></h2>
              <p className="mt-2 flex-1 text-[16px] leading-relaxed text-ink/80">{p.description}</p>
              <Link href={`/blog/${p.slug}`} className="mt-4 inline-flex items-center gap-1.5 font-semibold text-brand" aria-label={`Read: ${p.title}`}>
                Read it <Arrow />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
