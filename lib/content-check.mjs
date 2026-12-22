// Checks content/site.json. Used by the tests, by next.config.mjs (a broken content
// file stops the build) and by the assemble script. Plain JS so all three can load it.
import { existsSync } from 'node:fs';
import { BLOCKS, DIALS, FONT_PAIRS, SOCIAL } from './blocks.mjs';
import { customFontErrors } from './google-fonts.mjs';

export const ASK_RE = /\[\[ASK:\s*([^\]]*?)\s*\]\]/g;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const COLORS = ['brand', 'dark', 'action', 'soft', 'mist', 'ink', 'highlight'];

/** WCAG contrast ratio of two #rrggbb colors. */
export function contrast(a, b) {
  const lum = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** A color drawn at some opacity over a background, as the eye sees it. */
export function blend(fg, alpha, bg) {
  const ch = (h, i) => parseInt(h.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map(i => Math.round(ch(fg, i) * alpha + ch(bg, i) * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}

// Text/background pairs the pages actually use (normal-size text, so 4.5:1 each).
// "ink@0.7" = ink text at 70% opacity (Tailwind text-ink/70): the faintest each page uses.
export const CONTRAST_PAIRS = [
  ['ink@0.7', '#ffffff', 'secondary text on white'],
  // paper = the page background (theme.colors.paper; white when not set).
  ['ink@0.7', 'paper', 'secondary text on the page'],
  ['ink', 'paper', 'body text on the page'],
  ['dark', 'paper', 'headings on the page'],
  ['brand', 'paper', 'brand-colored links and labels on the page'],
  ['action', 'paper', 'form error text on the page'],
  ['ink@0.7', 'mist', 'secondary text on mist sections'],
  ['ink@0.7', 'soft', 'secondary text on soft sections'],
  ['#ffffff@0.6', 'dark', 'small print in the footer'],
  ['#ffffff@0.85', 'brand', 'text on brand-colored bands'],
  ['#ffffff', 'brand', 'white text on brand buttons and bands'],
  ['#ffffff', 'action', 'white text on call buttons'],
  ['#ffffff', 'dark', 'white text on the footer and top bar'],
  ['brand', '#ffffff', 'brand-colored links and labels on white'],
  ['brand', 'soft', 'brand-colored links and hover states on soft backgrounds'],
  ['brand', 'mist', 'brand-colored links on mist sections'],
  ['action', '#ffffff', 'form error text on white'],
  ['ink', '#ffffff', 'body text on white'],
  ['ink', 'mist', 'body text on mist sections'],
  ['ink', 'soft', 'body text on soft sections'],
  ['dark', 'highlight', 'announcement bar text'],
  ['dark', 'soft', 'headings on soft sections and flat cards'],
  ['dark', 'mist', 'headings on mist sections and flat cards'],
];

// Pairs only some looks use (theme.look).
export const LOOK_PAIRS = [
  [{ hero: 'photo' }, '#ffffff@0.85', 'dark@0.78', 'hero text over the darkened photo'],
];

/** Every readability problem with a set of theme colors, for the given look. */
export function colorErrors(colors, look = {}) {
  return colorProblems(colors, look).map(p => p.message);
}

/** Like colorErrors, with the theme colour names involved in each problem ({ message, roles }). */
export function colorProblems(colors, look = {}) {
  const col = k => (k.startsWith('#') ? k : k === 'paper' ? colors.paper ?? '#ffffff' : colors[k]);
  const out = [];
  const pairs = [...CONTRAST_PAIRS, ...LOOK_PAIRS.filter(([when]) => Object.entries(when).every(([d, v]) => look?.[d] === v)).map(p => p.slice(1))];
  for (const [fgSpec, bgSpec, where] of pairs) {
    const [bgName, bgAlpha] = bgSpec.split('@');
    const bg = bgAlpha ? blend(col(bgName), Number(bgAlpha), '#ffffff') : col(bgName);
    const [fgName, alpha] = fgSpec.split('@');
    const fg = alpha ? blend(col(fgName), Number(alpha), bg) : col(fgName);
    const r = contrast(fg, bg);
    if (r < 4.5) out.push({ message: `Colors too close for ${where}: ${r.toFixed(2)}:1 (needs 4.5:1). Adjust theme.colors.`,
      roles: [fgName, bgName].filter(n => !n.startsWith('#')) });
  }
  return out;
}

// Content keys that belong to each block (dropped when the block is off).
const BLOCK_DATA = { 'service-areas': ['areas', 'areasIntro'] };
for (const [id, b] of Object.entries(BLOCKS)) BLOCK_DATA[id] = [...new Set([...(BLOCK_DATA[id] ?? []), b.data])];

/** The content without the data of blocks that are switched off. */
export function activeContent(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return c;
  const on = new Set(Array.isArray(c.blocks) ? c.blocks : []);
  const out = { ...c };
  for (const [id, keys] of Object.entries(BLOCK_DATA)) if (!on.has(id)) for (const k of keys) delete out[k];
  return out;
}

// Form choices must survive the form's own clean-up unchanged and fit the server's limit.
export const NEED_MAX = 100;

/** Every image path the content refers to. */
export function imagePaths(c) {
  const out = [];
  const add = v => { if (typeof v === 'string' && v) out.push(v); };
  add(c?.business?.logo); add(c?.home?.image);
  for (const s of Array.isArray(c?.services) ? c.services : []) add(s?.image);
  for (const i of Array.isArray(c?.about?.images) ? c.about.images : []) add(i?.src);
  for (const g of Array.isArray(c?.gallery) ? c.gallery : []) add(g?.src);
  return out;
}

/** Every owner-question marker in the content, with where it is. */
export function findAsks(value, path = '') {
  const out = [];
  if (typeof value === 'string') {
    for (const m of value.matchAll(ASK_RE)) out.push({ path, question: m[1] });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => out.push(...findAsks(v, `${path}[${i}]`)));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) out.push(...findAsks(v, path ? `${path}.${k}` : k));
  }
  return out;
}

// The page section each part of the content shows up in, named the way the owner sees it.
export const SECTION_NAMES = {
  business: 'Business details', seo: 'Search listing', home: 'Home page', promises: 'Promises to customers',
  services: 'Services', about: 'About page', contact: 'Contact page', areasIntro: 'Service areas', areas: 'Service areas',
  reviews: 'Reviews', faq: 'FAQ', financing: 'Financing', emergency: 'Emergency banner', gallery: 'Gallery',
  brands: 'Brands serviced', specials: 'Specials and coupons', plans: 'Maintenance plans', careers: 'Careers',
  announcement: 'Announcement bar', posts: 'Blog',
};

/** "promises[1].title" → ["promises", 1, "title"]. */
export function parsePath(path) {
  return String(path).match(/[^.[\]]+/g)?.map(k => (/^\d+$/.test(k) ? Number(k) : k)) ?? [];
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** The value at a findAsks-style path, or undefined (arrays only by index, objects only by own key). */
export function getAt(obj, path) {
  let v = obj;
  for (const k of parsePath(path)) {
    if (v === null || typeof v !== 'object' || UNSAFE_KEYS.has(k)) return undefined;
    if (Array.isArray(v) !== (typeof k === 'number') || !Object.hasOwn(v, k)) return undefined;
    v = v[k];
  }
  return v;
}

/** Demo pictures (from the starter) still used where the site shows them. They must be replaced before launch. */
export function demoImages(c) {
  return imagePaths(activeContent(c)).filter(src => /^\/images\/demo-/.test(src));
}

/** Which page section a content path belongs to. */
export function askSection(path) {
  const key = String(parsePath(path)[0] ?? '');
  return SECTION_NAMES[key] ?? (key.charAt(0).toUpperCase() + key.slice(1));
}

/**
 * Wording the design agent drafted that the owner has not checked yet. content.drafts maps a
 * draft id to { path, text, question }: where it was put, the wording, and the owner question it
 * answered. A record is removed only when the owner approves or rewrites that wording in Site
 * Studio. Moving, editing or deleting the text, or switching its block off, never clears it,
 * so nothing can stand in for the owner's check.
 * Each item: { id, path, text (as drafted), question, current (the text at path now, or null), changed }.
 */
export function pendingDrafts(c) {
  const d = c && typeof c === 'object' ? c.drafts : null;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return [];
  return Object.entries(d)
    .filter(([, x]) => x && typeof x === 'object' && typeof x.text === 'string' && typeof x.path === 'string')
    .map(([id, x]) => {
      const now = getAt(c, x.path);
      const current = typeof now === 'string' ? now : null;
      return { id, path: x.path, text: x.text, question: typeof x.question === 'string' ? x.question : '', current, changed: current !== x.text };
    });
}

/** publicDir (a file: URL ending in /) turns on the "image file exists" check. */
export function checkContent(c, { publicDir } = {}) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  const str = v => typeof v === 'string' && v.trim().length > 0;
  const list = v => Array.isArray(v) && v.length > 0;
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  // A list whose items must be objects with these text fields filled in. Returns the usable items.
  const items = (v, path, fields, { allowEmpty = false, optional = [] } = {}) => {
    if (!Array.isArray(v) || (!allowEmpty && !v.length)) { errors.push(`${path} needs at least one item.`); return []; }
    v.forEach((x, i) => {
      if (!obj(x)) { errors.push(`${path}[${i}] must be an object.`); return; }
      for (const k of fields) need(str(x[k]), `${path}[${i}].${k} is required.`);
      for (const k of optional) need(x[k] === undefined || x[k] === null || typeof x[k] === 'string', `${path}[${i}].${k} must be text.`);
    });
    return v.filter(obj);
  };
  // An optional list of non-empty text.
  const texts = (v, path) => {
    if (v === undefined || v === null) return;
    if (!Array.isArray(v)) { errors.push(`${path} must be a list of text.`); return; }
    v.forEach((x, i) => need(str(x), `${path}[${i}] must be non-empty text.`));
  };

  if (!obj(c)) return { errors: ['Content must be an object.'], asks: [] };
  // Optional text fields: absent/null, or real text (anything else breaks rendering).
  const optText = (v, path) => need(v === undefined || v === null || typeof v === 'string', `${path} must be text.`);
  for (const k of ['badge', 'headlineAccent', 'image', 'imageAlt']) optText(c.home?.[k], `home.${k}`);
  for (const k of ['contactName', 'logo', 'googleReviewsUrl']) optText(c.business?.[k], `business.${k}`);
  if (Array.isArray(c.blocks) && c.blocks.includes('service-areas')) optText(c.areasIntro, 'areasIntro');
  need(c.business?.textable === undefined || typeof c.business?.textable === 'boolean', 'business.textable must be true or false.');

  need(Array.isArray(c.blocks), 'blocks must be a list.');
  const blocks = Array.isArray(c.blocks) ? c.blocks : [];
  for (const b of blocks) need(Object.hasOwn(BLOCKS, b), `Unknown block "${b}". Known: ${Object.keys(BLOCKS).join(', ')}.`);
  need(new Set(blocks).size === blocks.length, 'blocks lists a block twice.');

  if (c.theme?.fonts === 'custom') for (const e of customFontErrors(c.theme.customFonts)) need(false, e);
  else need(FONT_PAIRS.includes(c.theme?.fonts), `theme.fonts must be one of ${FONT_PAIRS.join(', ')}, or "custom" with theme.customFonts.`);
  for (const k of COLORS) need(HEX.test(c.theme?.colors?.[k] ?? ''), `theme.colors.${k} must be a #rrggbb color.`);
  need(c.theme?.colors?.paper === undefined || HEX.test(c.theme.colors.paper), 'theme.colors.paper (the page background) must be a #rrggbb color, or left out for white.');
  const look = c.theme?.look;
  need(look === undefined || obj(look), 'theme.look must be an object.');
  if (obj(look)) for (const [k, v] of Object.entries(look))
    need(Object.hasOwn(DIALS, k) && DIALS[k].includes(v), `theme.look.${k} must be one of ${(DIALS[k] ?? []).join(', ') || '(unknown dial; known: ' + Object.keys(DIALS).join(', ') + ')'}.`);

  const b = obj(c.business) ? c.business : {};
  for (const k of ['name', 'legalName', 'schemaType', 'phone', 'phoneE164', 'email', 'url', 'baseCity', 'region', 'serviceAreaLabel', 'hours'])
    need(str(b[k]), `business.${k} is required.`);
  need(/^\+\d{8,15}$/.test(b.phoneE164 ?? ''), 'business.phoneE164 must look like +15551234567.');
  need(/^https:\/\/[^\s/]+$/.test(b.url ?? ''), 'business.url must be https://domain with no path or trailing slash.');
  need(b.since === null || b.since === undefined || (Number.isInteger(b.since) && b.since > 1800), 'business.since must be a year or null.');
  need(b.freeEstimates === undefined || typeof b.freeEstimates === 'boolean', 'business.freeEstimates must be true or false.');
  if (b.social !== undefined && b.social !== null) {
    if (!obj(b.social)) need(false, 'business.social must map networks to addresses.');
    else for (const [k, v] of Object.entries(b.social)) {
      const net = SOCIAL[k];
      let host = '';
      try { host = new URL(String(v)).hostname; } catch { /* not an address */ }
      need(!!net, `business.social.${k} is not a known network (${Object.keys(SOCIAL).join(', ')}).`);
      if (net) need(/^https:\/\//.test(String(v)) && net[1].includes(host), `business.social.${k} must be an https address on ${net[1][0]}.`);
    }
  }
  if (b.license !== null && b.license !== undefined) need(obj(b.license) && str(b.license.label) && str(b.license.number), 'business.license needs label and number (or null).');

  need(str(c.seo?.title) && str(c.seo?.description), 'seo.title and seo.description are required.');
  for (const k of ['headline', 'intro', 'aboutTitle', 'aboutText']) need(str(c.home?.[k]), `home.${k} is required.`);
  need(Array.isArray(c.home?.highlights), 'home.highlights must be a list.');
  texts(c.home?.highlights, 'home.highlights');
  items(c.promises, 'promises', ['title', 'body']);

  const slugs = new Set();
  for (const [i, s] of items(c.services, 'services', ['name', 'short', 'intro']).entries()) {
    need(SLUG.test(s.slug ?? ''), `services[${i}].slug must be lowercase-with-dashes.`);
    need(!slugs.has(s.slug), `services[${i}].slug "${s.slug}" is used twice.`);
    slugs.add(s.slug);
    need(list(s.includes), `services[${i}].includes needs at least one item.`);
    texts(s.includes, `services[${i}].includes`);
    texts(s.signs, `services[${i}].signs`);
    optText(s.image, `services[${i}].image`); optText(s.imageAlt, `services[${i}].imageAlt`);
    if (s.image) need(str(s.imageAlt), `services[${i}].imageAlt is required when there is an image.`);
  }

  need(str(c.about?.title) && str(c.about?.intro), 'about.title and about.intro are required.');
  texts(c.about?.paragraphs, 'about.paragraphs');
  texts(c.about?.facts, 'about.facts');
  if (c.about?.images !== undefined) items(c.about.images, 'about.images', ['src', 'alt'], { allowEmpty: true });
  need(str(c.contact?.intro), 'contact.intro is required.');
  need(str(c.contact?.formInbox), 'contact.formInbox is required.');
  const labels = items(c.contact?.needs, 'contact.needs', ['label']).map(n => n.label);
  need(new Set(labels).size === labels.length, 'contact.needs has the same choice twice.');
  labels.forEach((l, i) => {
    if (typeof l !== 'string') return;
    need(l === l.replace(/\s+/g, ' ').trim() && !/[\u0000-\u001f\u007f]/.test(l), `contact.needs[${i}].label has extra spaces or hidden characters.`);
    need(l.length <= NEED_MAX, `contact.needs[${i}].label is longer than ${NEED_MAX} characters.`);
  });

  const on = name => blocks.includes(name);
  if (on('service-areas')) {
    const seen = new Set();
    for (const [i, a] of items(c.areas, 'areas', ['name'], { optional: ['intro'] }).entries()) {
      need(SLUG.test(a.slug ?? '') && !seen.has(a.slug), `areas[${i}].slug must be unique lowercase-with-dashes.`);
      seen.add(a.slug);
    }
  }
  if (on('reviews')) for (const [i, r] of items(c.reviews, 'reviews', ['name', 'text', 'source'], { optional: ['date', 'topic'] }).entries())
    need(r.stars === undefined || [1, 2, 3, 4, 5].includes(r.stars), `reviews[${i}].stars must be 1-5 (only when the source shows stars).`);
  if (on('faq')) items(c.faq, 'faq', ['q', 'a']);
  if (on('financing')) { need(str(c.financing?.intro), 'The financing block needs financing.intro.'); texts(c.financing?.points, 'financing.points'); optText(c.financing?.applyUrl, 'financing.applyUrl'); }
  if (on('emergency')) need(str(c.emergency?.text), 'The emergency block needs emergency.text.');
  if (on('gallery')) items(c.gallery, 'gallery', ['src', 'alt'], { optional: ['caption'] });
  if (on('brands')) items(c.brands, 'brands', ['name'], { optional: ['note'] });
  if (on('specials')) for (const [i, s] of items(c.specials, 'specials', ['title'], { allowEmpty: true, optional: ['body', 'terms'] }).entries())
    need(DATE.test(s.ends ?? ''), `specials[${i}].ends must be a date (YYYY-MM-DD).`);
  if (on('plans')) for (const [i, p] of items(c.plans, 'plans', ['name'], { optional: ['price', 'note'] }).entries()) {
    need(list(p.includes), `plans[${i}].includes needs at least one item.`);
    texts(p.includes, `plans[${i}].includes`);
  }
  if (on('careers')) { need(str(c.careers?.intro), 'The careers block needs careers.intro.'); items(c.careers?.roles, 'careers.roles', ['title'], { allowEmpty: true, optional: ['type', 'body'] }); optText(c.careers?.applyEmail, 'careers.applyEmail'); }
  if (on('blog')) {
    const seen = new Set();
    for (const [i, p] of items(c.posts, 'posts', ['slug', 'title', 'description', 'body'], { allowEmpty: true, optional: ['imageAlt'] }).entries()) {
      need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug ?? '') && p.slug.length <= 80, `posts[${i}].slug must be lowercase words joined by dashes.`);
      need(!seen.has(p.slug), `posts[${i}].slug "${p.slug}" is used twice.`); seen.add(p.slug);
      need(DATE.test(p.date ?? ''), `posts[${i}].date must be a date (YYYY-MM-DD).`);
      need(p.image === undefined || p.image === null || typeof p.image === 'string', `posts[${i}].image must be a picture path or null.`);
    }
  }
  if (on('announcement')) optText(c.announcement?.href, 'announcement.href');
  if (on('announcement')) need(str(c.announcement?.text) && DATE.test(c.announcement?.ends ?? ''), 'The announcement needs text and an end date (YYYY-MM-DD).');

  // Readable colors: every text/background pair the pages use must reach 4.5:1.
  if (COLORS.every(k => HEX.test(c.theme?.colors?.[k] ?? '')) && (c.theme.colors.paper === undefined || HEX.test(c.theme.colors.paper)))
    for (const e of colorErrors(c.theme.colors, obj(c.theme.look) ? c.theme.look : {})) need(false, e);

  // Images: files under public/ only (the site's CSP and image optimizer serve local files).
  const active = activeContent(c);
  for (const src of imagePaths(active)) {
    const local = src.startsWith('/') && !src.startsWith('//') && !src.includes('..') && !src.includes('\\');
    need(local, `Image path "${src}" must be a file under public/, written like /images/photo.webp.`);
    if (publicDir && local) need(existsSync(new URL(`.${src}`, publicDir)), `Image "${src}" is missing from public/.`);
  }

  need(c.redirects === undefined || Array.isArray(c.redirects), 'redirects must be a list of [from, to] pairs.');
  for (const [i, r] of (Array.isArray(c.redirects) ? c.redirects : []).entries())
    need(Array.isArray(r) && r.length === 2 && r.every(x => typeof x === 'string' && x.startsWith('/')), `redirects[${i}] must be ["/old", "/new"].`);

  // Owner questions count only where the content is actually used.
  const asks = findAsks(active);
  // A marker the question pattern cannot read (e.g. with a "]" inside) would slip past the launch check.
  const markers = (JSON.stringify(active).match(/\[\[ASK:/g) ?? []).length;
  need(markers === asks.length, 'An owner question marker is broken: write it as [[ASK: question]] with no ] inside the question.');
  // Paths like "about.intro" or "areas[2].intro" name each field; a key that itself contains
  // ".", "[" or "]" would make two fields share a path. (drafts is keyed by such paths, so it is skipped.)
  const oddKeys = [];
  const walkKeys = (v, path) => {
    if (Array.isArray(v)) v.forEach((x, i) => walkKeys(x, `${path}[${i}]`));
    else if (obj(v)) for (const [k, x] of Object.entries(v)) {
      if (!path && k === 'drafts') continue;
      if (/[.[\]]/.test(k) || /^\d+$/.test(k)) oddKeys.push(path ? `${path}.${k}` : k);
      walkKeys(x, path ? `${path}.${k}` : k);
    }
  };
  walkKeys(c, '');
  need(!oddKeys.length, `Content keys cannot contain ".", "[" or "]" or be only digits: ${oddKeys.slice(0, 3).join(', ')}.`);
  need(c.drafts === undefined || (obj(c.drafts) && Object.values(c.drafts).every(x => obj(x) && typeof x.text === 'string' && typeof x.path === 'string')),
    'drafts must map a draft id to { path, text, question }.');
  // Every unchecked draft counts, even one whose field was moved, deleted or switched off.
  return { errors, asks, drafts: pendingDrafts(c), demoImages: demoImages(c) };
}
