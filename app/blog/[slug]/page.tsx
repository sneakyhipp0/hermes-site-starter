import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CallButtons, CtaBand, PageHero } from '@/components/Blocks';
import Markdown from '@/components/Markdown';
import { business, content, fmtDate, has, publishedPosts, withSeo } from '@/lib/site';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return has('blog') ? (content.posts ?? []).map(p => ({ slug: p.slug })) : [];
}

const find = (slug: string) => publishedPosts().find(p => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = find((await params).slug);
  if (!p) return {};
  return withSeo(`/blog/${p.slug}`, {
    title: p.title,
    description: p.description,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: 'article', title: p.title, description: p.description, publishedTime: p.date },
  });
}

export default async function BlogPost({ params }: Props) {
  const p = find((await params).slug);
  if (!p) notFound();
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description,
    datePublished: p.date, url: `${business.url}/blog/${p.slug}`, author: { '@type': 'Organization', name: business.name },
    publisher: { '@type': 'Organization', name: business.name },
  };
  return (
    <>
      <PageHero eyebrow={fmtDate(p.date)} title={p.title} intro={p.description} image={p.image ?? undefined} imageAlt={p.imageAlt} />
      <article className="pb-16">
        <div className="wrap max-w-3xl">
          <Markdown source={p.body} />
          <div className="mt-10"><CallButtons /></div>
          <p className="mt-8"><Link href="/blog" className="font-semibold text-brand underline">More tips and news</Link></p>
        </div>
      </article>
      <CtaBand />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
