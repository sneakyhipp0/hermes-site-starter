import type { Metadata } from 'next';
import { business, Reach, withSeo } from '@/lib/site';

export const metadata: Metadata = withSeo('/privacy', { title: 'Privacy', alternates: { canonical: '/privacy' } });

export default function Privacy() {
  return (
    <section className="wrap max-w-3xl py-14">
      <h1 className="text-4xl font-extrabold">Privacy</h1>
      <div className="prose-site mt-6 text-[17px]">
        <p>This website does not use advertising or tracking cookies.</p>
        <p>
          If you use the service request form, the details you enter are emailed to {business.name} so we can reply.
          If the form cannot send them, it prepares an email or text message on your own device instead, and nothing is sent until you choose to send it.
          The website does not keep a copy.
        </p>
        <p>Questions? {Reach} {business.legalName} at {business.phone}.</p>
      </div>
    </section>
  );
}
