import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CtaBand, PageHero } from '@/components/Blocks';
import { Briefcase, Mail, Phone } from '@/components/Icons';
import { business, content, openRoles, phoneHref, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/careers', {
  title: 'Careers',
  description: `Jobs at ${business.name}.`,
  alternates: { canonical: '/careers' },
});

// Hidden (and left out of menus and the sitemap) while there are no open roles.
export default function Careers() {
  const roles = openRoles();
  if (roles.length === 0) notFound();
  const apply = content.careers?.applyEmail;
  return (
    <>
      <PageHero eyebrow="Careers" title={`Work with ${business.name}`} intro={content.careers?.intro ?? ''}>
        <div className="flex flex-wrap gap-3">
          {apply && <a href={`mailto:${apply}?subject=${encodeURIComponent('Job application')}`} className="btn-action"><Mail /> Apply by email</a>}
          <a href={phoneHref} className="btn-ghost"><Phone /> Call {business.phone}</a>
        </div>
      </PageHero>
      <section className="pb-20">
        <ul className="wrap grid max-w-3xl gap-4">
          {roles.map(r => (
            <li key={r.title} className="card p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-brand"><Briefcase /></span>
                <div>
                  <h2 className="text-xl font-extrabold">{r.title}</h2>
                  {r.type && <p className="mt-1 text-sm font-semibold text-ink/70">{r.type}</p>}
                  {r.body && <p className="mt-3 text-[16px] leading-relaxed text-ink/80">{r.body}</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
