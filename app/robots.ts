import type { MetadataRoute } from 'next';
import { business, live } from '@/lib/site';

// Before launch crawlers may fetch pages so they SEE the noindex header/meta
// (blocking crawling would hide it). No sitemap until the owner approves launch.
export default function robots(): MetadataRoute.Robots {
  if (!live) return { rules: { userAgent: '*', allow: '/' } };
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${business.url}/sitemap.xml` };
}
