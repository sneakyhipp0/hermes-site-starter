import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CallButtons, CheckList, CtaBand, PageHero } from '@/components/Blocks';
import { business, content, has, Reach, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/maintenance-plans', {
  title: 'Maintenance Plans',
  description: `Maintenance plans from ${business.name}.`,
  alternates: { canonical: '/maintenance-plans' },
});

export default function Plans() {
  if (!has('plans')) notFound();
  const plans = content.plans ?? [];
  return (
    <>
      <PageHero eyebrow="Maintenance plans" title="Maintenance plans"
        intro={`${Reach} us to sign up or ask which plan fits.`} />
      <section className="pb-20">
        <ul className={`wrap grid gap-6 ${plans.length > 2 ? 'lg:grid-cols-3' : ''} ${plans.length > 1 ? 'md:grid-cols-2' : 'max-w-2xl'}`}>
          {plans.map(p => (
            <li key={p.name} className="card flex flex-col p-6 sm:p-8">
              <h2 className="text-2xl font-extrabold">{p.name}</h2>
              {p.price && <p className="mt-2 text-xl font-bold text-brand">{p.price}</p>}
              <CheckList items={p.includes} className="mt-5 flex-1" />
              {p.note && <p className="mt-5 text-sm text-ink/70">{p.note}</p>}
            </li>
          ))}
        </ul>
        <div className="wrap mt-8"><CallButtons /></div>
      </section>
      <CtaBand />
    </>
  );
}
