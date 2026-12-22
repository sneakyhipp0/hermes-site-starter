import { track } from '@vercel/analytics/server';
import { createContactHandler } from '@/lib/contact-server.mjs';
import { business, content } from '@/lib/site';

export const runtime = 'nodejs';

const handle = createContactHandler({
  needs: content.contact.needs.map(n => n.label),
  inbox: content.contact.formInbox,
  siteName: business.name,
  // Counted in Vercel Web Analytics (Site Studio's visitors and calls panel); only real sends.
  onSent: (req: Request) => track('Form sent', undefined, { request: req }),
  siteHost: new URL(business.url).host,
});

export async function POST(req: Request) {
  return handle(req);
}
