import Link from 'next/link';
import { CallButtons } from '@/components/Blocks';
import { reach } from '@/lib/site';

export default function NotFound() {
  return (
    <section className="wrap max-w-2xl py-20">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-3 text-4xl font-extrabold">That page moved or no longer exists.</h1>
      <p className="mt-4 text-lg text-ink/75">Head to the <Link className="font-semibold text-brand underline" href="/">home page</Link>, or {reach} us directly.</p>
      <div className="mt-8"><CallButtons /></div>
    </section>
  );
}
