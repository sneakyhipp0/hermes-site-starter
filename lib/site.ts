// The one place pages read the business from. Edit content/site.json, not the pages.
import raw from '@/content/site.json';
import { DEFAULT_LOOK, SOCIAL } from './blocks.mjs';
import { ASK_RE, activeContent, askSection, findAsks, pendingDrafts } from './content-check.mjs';
import type { Metadata } from 'next';
import type { BlockId, Content, Look } from './types';

export const live = process.env.SITE_LIVE === '1';

// Before launch, unanswered owner questions show up visibly in the preview.
// (With SITE_LIVE=1 the build refuses to run while any are left; see next.config.mjs.)
function showAsks<T>(v: T): T {
  if (typeof v === 'string') return v.replace(ASK_RE, (_, q: string) => `⟨to confirm: ${q}⟩`) as T;
  if (Array.isArray(v)) return v.map(showAsks) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, showAsks(x)])) as T;
  return v;
}

export const content: Content = showAsks(raw as unknown as Content);
/** Owner questions still open (always empty on a live site: the build refuses otherwise). */
const asks = findAsks(activeContent(raw));
export const openQuestions = asks.map(a => a.question);

/** Drafted wording the owner still has to check (shown on the page as normal text). */
export const draftsToCheck = pendingDrafts(raw);

/** Open questions grouped by site section, in page order, numbered 1…N across all groups. */
export const openQuestionGroups: { section: string; items: { n: number; question: string }[] }[] = [];
for (const a of asks) {
  const section = askSection(a.path);
  let g = openQuestionGroups.find(x => x.section === section);
  if (!g) openQuestionGroups.push(g = { section, items: [] });
  g.items.push({ n: 0, question: a.question.charAt(0).toUpperCase() + a.question.slice(1) });
}
let counter = 0;
for (const g of openQuestionGroups) for (const it of g.items) it.n = ++counter;
export const business = content.business;

/** A page's Google title and description, unless the owner changed them in Site Studio (content seo.pages). */
export function withSeo(path: string, meta: Metadata): Metadata {
  const o = content.seo.pages?.[path];
  if (!o) return meta;
  return {
    ...meta,
    ...(o.title ? { title: { absolute: o.title } } : {}),
    ...(o.description ? { description: o.description } : {}),
  };
}

export const has = (block: BlockId) => content.blocks.includes(block);

/** The design dials (theme.look), with defaults filled in. */
export const look = { ...DEFAULT_LOOK, ...(content.theme.look ?? {}) } as Look;

const digits = business.phoneE164.replace(/[^\d+]/g, '');
export const phoneHref = `tel:${digits}`;
/** The business's social profiles as [label, address], in the order of lib/blocks.mjs SOCIAL. */
export const socialLinks = (): [string, string][] => Object.entries(SOCIAL)
  .filter(([k]) => typeof business.social?.[k as keyof NonNullable<typeof business.social>] === 'string')
  .map(([k, [label]]) => [label, business.social![k as keyof NonNullable<typeof business.social>] as string]);
export const smsHref = business.textable === true ? `sms:${digits}` : null;
/** "call or text" only when the owner confirmed texting. */
export const reach = smsHref ? 'call or text' : 'call';
export const Reach = smsHref ? 'Call or text' : 'Call';
export const emailHref = `mailto:${business.email}`;
export const textLabel = business.contactName ? `Text ${business.contactName}` : 'Text us';
export const callLabel = business.hours === '24/7' ? 'Call 24/7' : 'Call now';
export const licenseText = business.license ? `${business.license.label} ${business.license.number}` : null;

/** YYYY-MM-DD for "today" (pages rebuild hourly, so expired items drop off on their own). */
export const today = () => new Date().toISOString().slice(0, 10);
/** "2026-12-22" -> "December 22, 2026". */
export const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const activeSpecials = () => (has('specials') ? (content.specials ?? []).filter(s => s.ends >= today()) : []);
export const activeAnnouncement = () =>
  has('announcement') && content.announcement && content.announcement.ends >= today() ? content.announcement : null;
/** Blog posts whose date has come, newest first (pages rebuild hourly, so a dated post appears on its day). */
export const publishedPosts = () => (has('blog') ? [...(content.posts ?? [])].filter(p => p.date <= today()).sort((a, b) => b.date.localeCompare(a.date)) : []);
export const openRoles = () => (has('careers') ? content.careers?.roles ?? [] : []);

export type NavItem = { href: string; label: string };

/** Main menu: only pages that exist for this site. */
export function mainNav(): NavItem[] {
  const items: (NavItem | false)[] = [
    { href: '/services', label: 'Services' },
    has('gallery') && { href: '/gallery', label: 'Our Work' },
    has('specials') && activeSpecials().length > 0 && { href: '/specials', label: 'Specials' },
    has('reviews') && { href: '/reviews', label: 'Reviews' },
    { href: '/about', label: 'About' },
    has('service-areas') && { href: '/service-areas', label: 'Service Area' },
    has('faq') && { href: '/faq', label: 'FAQ' },
  ];
  return items.filter(Boolean) as NavItem[];
}

/** Footer "Company" links: every other page this site has. */
export function companyNav(): NavItem[] {
  const items: (NavItem | false)[] = [
    { href: '/about', label: 'About' },
    has('reviews') && { href: '/reviews', label: 'Reviews' },
    has('plans') && { href: '/maintenance-plans', label: 'Maintenance Plans' },
    has('financing') && { href: '/financing', label: 'Financing' },
    has('specials') && activeSpecials().length > 0 && { href: '/specials', label: 'Specials' },
    has('gallery') && { href: '/gallery', label: 'Our Work' },
    has('brands') && { href: '/brands', label: 'Brands We Service' },
    has('service-areas') && { href: '/service-areas', label: 'Service Area' },
    has('faq') && { href: '/faq', label: 'FAQ' },
    has('careers') && openRoles().length > 0 && { href: '/careers', label: 'Careers' },
    has('blog') && publishedPosts().length > 0 && { href: '/blog', label: 'Tips and news' },
    { href: '/contact', label: 'Contact' },
    { href: '/privacy', label: 'Privacy' },
  ];
  return items.filter(Boolean) as NavItem[];
}

/** Every page, for the sitemap. */
export function allPaths(): string[] {
  return [
    '', '/services', ...content.services.map(s => `/services/${s.slug}`), '/about', '/contact', '/privacy',
    ...(has('service-areas') ? ['/service-areas', ...(content.areas ?? []).map(a => `/service-areas/${a.slug}`)] : []),
    ...(has('reviews') ? ['/reviews'] : []),
    ...(has('faq') ? ['/faq'] : []),
    ...(has('financing') ? ['/financing'] : []),
    ...(has('gallery') ? ['/gallery'] : []),
    ...(has('brands') ? ['/brands'] : []),
    ...(has('specials') && activeSpecials().length > 0 ? ['/specials'] : []),
    ...(has('plans') ? ['/maintenance-plans'] : []),
    ...(has('careers') && openRoles().length > 0 ? ['/careers'] : []),
    ...(publishedPosts().length > 0 ? ['/blog', ...publishedPosts().map(p => `/blog/${p.slug}`)] : []),
  ];
}

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(' ');
/** Theme colors as CSS variables ("r g b"), read by tailwind.config.ts. */
export const themeVars = Object.fromEntries(
  Object.entries({ paper: '#ffffff', ...content.theme.colors }).map(([k, v]) => [`--c-${k}`, hex(v)]),
) as Record<string, string>;
