import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { Arrow, Pin } from '@/components/Icons';
import { business, content, has, Reach, withSeo } from '@/lib/site';

type Props = { params: Promise<{ city: string }> };
const areas = () => (has('service-areas') ? content.areas ?? [] : []);

export function generateStaticParams() {
  return areas().map(a => ({ city: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const a = areas().find(x => x.slug === city);
  if (!a) return {};
  return withSeo(`/service-areas/${a.slug}`, {
    title: `${business.name} in ${a.name}, ${business.region}`,
    description: `${business.name} serves ${a.name}, ${business.region}: ${content.services.map(s => s.name).join(', ')}. Call ${business.phone}.`,
    alternates: { canonical: `/service-areas/${a.slug}` },
  });
}

export default async function AreaPage({ params }: Props) {
  const { city } = await params;
  const a = areas().find(x => x.slug === city);
  if (!a) notFound();
  const schema = {
    '@context': 'https://schema.org', '@type': business.schemaType, name: business.name, telephone: business.phoneE164,
    url: business.url, areaServed: { '@type': 'City', name: `${a.name}, ${business.region}` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <PageHero eyebrow="Service area" title={`${business.name} in ${a.name}`}
        intro={a.intro ?? `${business.name} serves ${a.name}, ${business.region}. ${Reach} us to book.`} />
      <section className="pb-14">
        <div className="wrap">
          <h2 className="text-2xl font-extrabold">Services in {a.name}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {content.services.map(s => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="card group flex h-full flex-col p-5 hover:shadow-lg">
                  <span className="text-lg font-bold text-dark group-hover:text-brand">{s.name}</span>
                  <span className="mt-1 text-[15px] text-ink/70">{s.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="sec-alt py-12">
        <div className="wrap">
          <h2 className="text-lg font-bold">Other areas</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {areas().filter(x => x.slug !== a.slug).map(x => (
              <li key={x.slug}>
                <Link href={`/service-areas/${x.slug}`} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-paper px-4 text-[15px] font-medium text-dark ring-1 ring-dark/10 hover:text-brand">
                  <Pin className="h-4 w-4 text-brand" /> {x.name}
                </Link>
              </li>
            ))}
            <li><Link href="/service-areas" className="inline-flex min-h-[44px] items-center gap-1.5 px-2 font-semibold text-brand hover:underline">All areas <Arrow /></Link></li>
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
