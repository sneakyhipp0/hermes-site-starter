import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckList, CtaBand, PageHero, ReviewCard } from '@/components/Blocks';
import { Arrow } from '@/components/Icons';
import { business, content, has, withSeo } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return content.services.map(s => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = content.services.find(x => x.slug === slug);
  if (!s) return {};
  return withSeo(`/services/${s.slug}`, {
    title: `${s.name} in ${business.baseCity}`,
    description: `${s.short} ${business.name}. Call ${business.phone}.`,
    alternates: { canonical: `/services/${s.slug}` },
  });
}

// Words from a service name, to find reviews that mention that kind of work.
const words = (t: string) => t.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const s = content.services.find(x => x.slug === slug);
  if (!s) notFound();
  const keys = words(`${s.name} ${s.slug}`);
  const related = has('reviews')
    ? (content.reviews ?? []).filter(r => keys.some(k => `${r.topic ?? ''} ${r.text}`.toLowerCase().includes(k))).slice(0, 2)
    : [];
  const others = content.services.filter(x => x.slug !== s.slug);

  return (
    <>
      <PageHero eyebrow="Service" title={s.name} intro={s.intro} image={s.image} imageAlt={s.imageAlt} />
      <section className="py-14 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-10">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">What&rsquo;s included</h2>
              <CheckList items={s.includes} className="mt-5" />
            </div>
            {s.signs && s.signs.length > 0 && (
              <div className="rounded-2xl bg-action/10 p-6 sm:p-8">
                <h2 className="text-2xl font-extrabold">Call us if you notice</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {s.signs.map(i => <li key={i} className="flex gap-3 text-[16px] text-ink/85"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-action" aria-hidden /> {i}</li>)}
                </ul>
              </div>
            )}
            {has('financing') && content.financing && (
              <p className="rounded-2xl bg-soft p-5 text-[16px] text-ink/85">
                {content.financing.intro} <Link href="/financing" className="font-semibold text-brand underline">About financing</Link>
              </p>
            )}
            {related.length > 0 && (
              <div>
                <h2 className="text-2xl font-extrabold">What customers say</h2>
                <div className="mt-5 grid gap-5 md:grid-cols-2">{related.map(r => <ReviewCard key={r.name + r.text.slice(0, 12)} r={r} />)}</div>
              </div>
            )}
          </div>
          {others.length > 0 && (
            <aside className="space-y-4">
              <div className="card p-6">
                <h2 className="text-lg font-bold">Other services</h2>
                <ul className="mt-3">
                  {others.map(o => (
                    <li key={o.slug}>
                      <Link href={`/services/${o.slug}`} className="flex min-h-[48px] items-center justify-between rounded-lg px-2 font-medium text-dark hover:bg-soft hover:text-brand">
                        {o.name} <Arrow />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
