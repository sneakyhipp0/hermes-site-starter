import { createContactHandler } from '@/lib/contact-server.mjs';
import { business, content } from '@/lib/site';

export const runtime = 'nodejs';

const handle = createContactHandler({
  needs: content.contact.needs.map(n => n.label),
  inbox: content.contact.formInbox,
  siteName: business.name,
  siteHost: new URL(business.url).host,
});

export async function POST(req: Request) {
  return handle(req);
}
