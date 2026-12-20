import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { Pin } from '@/components/Icons';
import { business, content, has, Reach, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/service-areas', {
  title: 'Service Area',
  description: `${business.name} serves ${business.serviceAreaLabel}: ${(content.areas ?? []).map(a => a.name).join(', ')}.`,
  alternates: { canonical: '/service-areas' },
});

export default function Areas() {
  if (!has('service-areas')) notFound();
  return (
    <>
      <PageHero eyebrow="Service area" title={`Serving ${business.serviceAreaLabel}`}
        intro={content.areasIntro ?? `${business.name} is based in ${business.baseCity}. Not sure if you're in range? ${Reach} us.`} />
      <section className="pb-20">
        <div className="wrap grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold">Cities we serve</h2>
            <ul className="mt-6 grid grid-cols-2 gap-3">
              {(content.areas ?? []).map(a => (
                <li key={a.slug}>
                  <Link href={`/service-areas/${a.slug}`} className="card flex min-h-[56px] items-center gap-2 px-4 font-semibold text-dark hover:text-brand">
                    <Pin className="h-5 w-5 shrink-0 text-brand" /> {a.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Available everywhere we serve</h2>
            <ul className="mt-6 space-y-2">
              {content.services.map(s => (
                <li key={s.slug}><Link href={`/services/${s.slug}`} className="flex min-h-[48px] items-center rounded-xl bg-mist px-4 font-medium text-dark hover:bg-soft hover:text-brand">{s.name}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
