// Old-site addresses -> pages of the new site, so old links and Google results keep working.
// Used by the New-site wizard's old-site import (lib/intake.mjs). Each old address is matched
// to the closest new page by its words (the page's address and title); one that matches
// nothing specific goes to the home page.

const words = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, ' and ').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
// Plural and singular count as the same word (driveways / driveway, repairs / repair, cities / city).
const stem = w => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const STOP = new Set(['the', 'and', 'our', 'us', 'in', 'of', 'for', 'to', 'a', 'an', 'page', 'html', 'htm', 'php', 'aspx', 'asp', 'index', 'home', 'www', 'llc', 'inc', 'co']);

// Words that mean the same page on almost every small-business site.
const KEYWORDS = [
  ['/about', ['about', 'story', 'company', 'who', 'team', 'history', 'mission', 'owner']],
  ['/contact', ['contact', 'quote', 'estimate', 'request', 'schedule', 'appointment', 'booking', 'book', 'call', 'location', 'directions', 'reach']],
  ['/reviews', ['reviews', 'review', 'testimonials', 'testimonial', 'feedback']],
  ['/gallery', ['gallery', 'portfolio', 'projects', 'project', 'work', 'photos', 'pictures']],
  ['/faq', ['faq', 'faqs', 'questions']],
  ['/careers', ['careers', 'career', 'jobs', 'employment', 'hiring', 'join']],
  ['/financing', ['financing', 'finance', 'payment', 'payments', 'credit']],
  ['/maintenance-plans', ['plans', 'plan', 'maintenance', 'membership', 'agreement', 'club']],
  ['/specials', ['specials', 'special', 'coupons', 'coupon', 'offers', 'deals', 'promotions']],
  ['/brands', ['brands', 'brand', 'manufacturers']],
  ['/blog', ['blog', 'news', 'articles', 'article', 'tips', 'posts']],
  ['/privacy', ['privacy', 'policy', 'terms']],
  ['/services', ['services', 'service', 'what', 'offer']],
  ['/service-areas', ['areas', 'area', 'locations', 'serve', 'served', 'cities', 'communities', 'region']],
];
const BLOCK_PAGE = { '/reviews': 'reviews', '/gallery': 'gallery', '/faq': 'faq', '/careers': 'careers', '/financing': 'financing',
  '/maintenance-plans': 'plans', '/specials': 'specials', '/brands': 'brands', '/service-areas': 'service-areas', '/blog': 'blog' };

/** The pages the new site will have: [{ path, words }]. */
export function newPages(spec) {
  const has = b => (spec.blocks ?? []).includes(b);
  const pages = [];
  for (const [path, kw] of KEYWORDS) if (!BLOCK_PAGE[path] || has(BLOCK_PAGE[path])) pages.push({ path, words: kw.map(stem), kind: 'keyword' });
  pages.push({ path: '/', words: [], kind: 'home' });
  for (const s of spec.services ?? []) if (s.slug && !String(s.name).startsWith('[[')) pages.push({ path: `/services/${s.slug}`, words: words(s.name), kind: 'named' });
  if (has('service-areas')) for (const a of spec.areas ?? []) pages.push({ path: `/service-areas/${a.slug}`, words: words(a.name), kind: 'named' });
  return pages;
}

// Old addresses Next.js can redirect safely: plain path characters only (no patterns or queries).
const SAFE = /^\/[A-Za-z0-9._~%\-/]*$/;
const ASSET = /\.(jpe?g|png|gif|webp|svg|ico|css|js|pdf|xml|txt|json|zip|mp4|mp3|woff2?|ttf)$/i;
// The new site's own non-page addresses (the contact form's API, Next.js files, generated images) are never redirected.
const SKIP = /^\/(api|_next|opengraph-image|twitter-image|icon|apple-icon|wp-(content|includes|admin|json)|feed|cdn-cgi|xmlrpc|cart|checkout|my-account|login|tag|author|category\/uncategorized)(\/|$)/i;

const INDEX = /\/(index|default)\.(html?|php|aspx?)$/i;

/**
 * Tidy an old address (the redirect's source, so it stays the address people really use): no
 * query, no trailing slash, no doubled slashes. Null if it cannot or need not be redirected.
 */
export function oldPath(raw) {
  let p = String(raw ?? '').trim();
  try { if (/^https?:/i.test(p)) p = new URL(p).pathname; } catch { return null; }
  p = p.split(/[?#]/)[0];
  if (!p.startsWith('/')) return null;
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  if (p === '/' || p.length > 200 || !SAFE.test(p) || ASSET.test(p) || SKIP.test(p)) return null;
  return p;
}

/**
 * Redirect pairs for the old site's pages: [["/old", "/new"]]. oldPages: [{ path, title }].
 * Old addresses that are already pages of the new site, or that cannot be redirected, are left out.
 */
export function redirectsFor(spec, oldPages) {
  const pages = newPages(spec);
  const exists = new Set(pages.map(p => p.path).concat(['/services', '/about', '/contact', '/privacy']));
  const out = new Map();
  for (const o of Array.isArray(oldPages) ? oldPages.slice(0, 500) : []) {
    const from = oldPath(o?.path);
    if (!from || exists.has(from) || exists.has(from.toLowerCase()) || out.has(from)) continue;
    // /about/index.html is the page /about: matched by that (and goes straight there if the new site has it).
    const page = from.replace(INDEX, '') || '/';
    if (page !== from && (page === '/' || exists.has(page.toLowerCase()))) { out.set(from, page === '/' ? '/' : page.toLowerCase()); continue; }
    const segs = page.toLowerCase().split('/').filter(Boolean);
    const last = words(segs.at(-1)), all = words(segs.join(' ')), title = words(o?.title);
    let best = null, score = 0;
    for (const p of pages) {
      if (p.kind === 'home') continue;
      // A named page (a service or a town) wins when half its name's words are in the old address,
      // or the old page's own name is part of it (/driveways -> Concrete Driveways).
      const hit = p.words.filter(w => all.includes(w)).length;
      const s = p.kind === 'named'
        ? (hit && (hit / p.words.length >= 0.5 || (last.length && last.every(w => p.words.includes(w)))) ? 3 + hit
          : p.words.length && p.words.every(w => title.includes(w)) ? 2 : 0)
        : (last.some(w => p.words.includes(w)) ? 1.5 : all.some(w => p.words.includes(w)) ? 1 : title.some(w => p.words.includes(w)) ? 0.5 : 0);
      if (s > score) { score = s; best = p.path; }
    }
    out.set(from, best ?? '/');
  }
  return [...out].slice(0, 200);
}
