/** @type {import('next').NextConfig} */
import { readFileSync } from 'node:fs';
import { checkContent } from './lib/content-check.mjs';

// Until the owner approves launch, every page carries noindex (Vercel previews
// included). Set SITE_LIVE=1 in the production environment to allow indexing.
const live = process.env.SITE_LIVE === '1';

// A broken content file stops the build, and a live build refuses while any
// owner question ([[ASK: ...]]) is still unanswered.
const content = JSON.parse(readFileSync(new URL('./content/site.json', import.meta.url), 'utf8'));
const checked = checkContent(content, { publicDir: new URL('./public/', import.meta.url) });
const asks = checked.asks;
// A missing image stops only a live build; previews just warn, so photos can come later.
const missingImages = checked.errors.filter(e => e.startsWith('Image '));
const errors = checked.errors.filter(e => !e.startsWith('Image ') || live);
if (errors.length) throw new Error(`content/site.json has problems:\n- ${errors.join('\n- ')}`);
if (missingImages.length && !live) console.warn(`Images to add before going live:\n- ${missingImages.join('\n- ')}`);
// What the public can reach must be finished: a live build (SITE_LIVE=1) and any Vercel
// production deployment, indexed or not, refuse while the owner still has to answer a
// question, check a drafted text or replace a demo picture. Previews keep building.
const production = live || process.env.VERCEL_ENV === 'production';
const unfinished = [
  ...asks.map(a => `owner question: ${a.question} (${a.path})`),
  ...checked.drafts.map(d => `drafted text the owner has not checked: ${d.path}`),
  ...checked.demoImages.map(src => `demo picture still in use: ${src}`),
];
if (production && unfinished.length) {
  throw new Error(`Not going live: ${unfinished.length} thing(s) still need the owner (see Owner questions in Site Studio):\n- ${unfinished.join('\n- ')}`);
}

const nextConfig = {
  // Site Studio's "Rebuild to match" works on a copy inside .studio/ that uses this
  // project's node_modules; it sets the root so Turbopack can reach them.
  ...(process.env.STUDIO_TURBO_ROOT ? { turbopack: { root: process.env.STUDIO_TURBO_ROOT }, outputFileTracingRoot: process.env.STUDIO_TURBO_ROOT } : {}),
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async headers() {
    const h = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" },
    ];
    if (!live) h.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' });
    return [{ source: '/:path*', headers: h }];
  },
  // Old-site addresses -> new pages (content.redirects), so old links and Google results keep working.
  async redirects() {
    return (content.redirects ?? []).map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
