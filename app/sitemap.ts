import type { MetadataRoute } from 'next';
import { allPaths, business } from '@/lib/site';

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  return allPaths().map(p => ({
    url: `${business.url}${p}`,
    changeFrequency: 'monthly',
    priority: p === '' ? 1 : p.startsWith('/services') ? 0.8 : 0.6,
  }));
}
