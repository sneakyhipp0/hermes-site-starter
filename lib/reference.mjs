// Turn a reference website's measured style into a design for this site.
// Site Studio's browser tool visits the reference and measures it (colours, fonts, corner
// sizes, header and hero type...); this file maps those measurements onto our own dials,
// fonts and a colour palette that passes the readability checks. Only style is taken:
// never the other site's text, images, logos or code.
import { DEFAULT_LOOK, DIALS } from './blocks.mjs';
import { colorErrors, colorProblems } from './content-check.mjs';
import { googleFontList } from './google-fonts.mjs';

// ---- colour helpers ---------------------------------------------------------

const HEX = /^#[0-9a-f]{6}$/i;
function toHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
function fromHsl({ h, s, l }) {
  const f = n => { const k = (n + h / 30) % 12; const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
}
const lighten = (hex, dl) => { const c = toHsl(hex); return fromHsl({ ...c, l: Math.max(0, Math.min(1, c.l + dl)) }); };
const colorful = hex => HEX.test(hex ?? '') && (({ s, l }) => s > 0.25 && l > 0.12 && l < 0.82)(toHsl(hex));
// Browsers' own link colours (unstyled links), not a design choice.
const BROWSER_LINKS = new Set(['#0000ee', '#0000ff', '#551a8b', '#ee0000']);
const hueGap = (a, b) => { const d = Math.abs(toHsl(a).h - toHsl(b).h) % 360; return Math.min(d, 360 - d); };

/** A palette in our seven roles from the colours measured on the reference. */
export function paletteFromReference(c = {}) {
  const buttons = (c.buttons ?? []).filter(b => colorful(b.bg)).sort((a, b) => (b.area ?? 0) - (a.area ?? 0)).map(b => b.bg);
  const links = (c.links ?? []).filter(x => !BROWSER_LINKS.has(String(x).toLowerCase()));
  const candidates = [c.header, c.headings, ...links, ...(c.sections ?? []), ...buttons].filter(colorful);
  const brand = candidates[0];
  const action = buttons.find(b => !brand || hueGap(b, brand) > 20) ?? buttons[0] ?? brand;
  const darkSrc = [c.header, c.footer, ...(c.sections ?? []), c.darkest].find(x => HEX.test(x ?? '') && toHsl(x).l < 0.25);
  const base = brand ?? (HEX.test(c.headings ?? '') ? c.headings : HEX.test(c.text ?? '') ? c.text : '#334155');
  const { h, s } = toHsl(base);
  const sat = brand ? Math.min(s, 0.6) : Math.min(s, 0.12);
  // Their page colour, when it is a light tint (cream, stone, mint...) rather than white.
  const pg = HEX.test(c.page ?? '') ? toHsl(c.page) : null;
  const paper = pg && pg.l >= 0.86 && pg.l < 0.995 ? c.page.toLowerCase() : null;
  const out = {
    brand: brand ?? fromHsl({ h, s: sat, l: 0.3 }),
    dark: darkSrc ?? fromHsl({ h, s: Math.min(sat, 0.45), l: 0.13 }),
    action: action ?? fromHsl({ h, s: sat, l: 0.36 }),
    soft: fromHsl({ h, s: Math.min(sat, 0.45), l: 0.93 }),
    mist: fromHsl({ h, s: Math.min(sat, 0.3), l: 0.975 }),
    ink: HEX.test(c.text ?? '') && toHsl(c.text).l < 0.3 ? c.text : fromHsl({ h, s: Math.min(sat, 0.25), l: 0.14 }),
    highlight: '#f2b51d',
  };
  if (paper) {
    // Section bands a step darker than the page, so they still show on it.
    out.paper = paper;
    out.mist = lighten(paper, -0.03);
    out.soft = fromHsl({ h: pg.h, s: Math.min(pg.s, 0.4), l: Math.max(0.8, pg.l - 0.06) });
  }
  return out;
}

/**
 * Make a palette pass the readability checks with as little change as possible:
 * darken the brand, call-button, dark and text colours a step at a time.
 */
export function readablePalette(colors, look = {}) {
  if (!colorErrors(colors, look).length) return { colors, adjusted: false };
  const c = { ...colors };
  for (let i = 0; i < 20; i++) {
    const problems = colorProblems(c, look);
    if (!problems.length) return { colors: c, adjusted: true };
    const roles = new Set(problems.flatMap(p => p.roles));
    // The strong colours get darker; the light section backgrounds get lighter.
    for (const k of ['brand', 'action', 'dark', 'ink']) if (roles.has(k)) c[k] = lighten(c[k], -0.03);
    for (const k of ['soft', 'mist', 'paper']) if (roles.has(k) && c[k]) c[k] = lighten(c[k], 0.01);
  }
  return colorErrors(c, look).length ? null : { colors: c, adjusted: true };
}

// ---- fonts -------------------------------------------------------------------

const CONDENSED = /condensed|oswald|bebas|anton|league gothic|fjalla|teko|barlow/i;
const SERIF = /serif|playfair|merriweather|lora|garamond|georgia|times|fraunces|libre baskerville|cormorant|dm serif|roboto slab|crimson/i;
const TECH = /grotesk|mono|plex|sora|space|manrope|archivo/i;
const clean = name => String(name ?? '').split(',')[0].trim().replace(/^["']|["']$/g, '');

/** Our closest ready-made font pair for a font name we cannot load. */
export function closestPair(name, generic = '') {
  const n = `${name} ${generic}`;
  if (/barlow/i.test(n)) return 'barlow';
  if (CONDENSED.test(n)) return 'oswald-source';
  if (SERIF.test(n) && !/sans/i.test(n)) return 'fraunces-source';
  if (TECH.test(n)) return 'grotesk-inter';
  return 'jakarta-inter';
}

// The Google fonts inside our ready-made pairs (lib/fonts/*.ts).
export const PAIR_FONTS = {
  'jakarta-inter': ['Plus Jakarta Sans', 'Inter'],
  barlow: ['Barlow Semi Condensed', 'Barlow'],
  'fraunces-source': ['Fraunces', 'Source Sans 3'],
  'oswald-source': ['Oswald', 'Source Sans 3'],
  'grotesk-inter': ['Space Grotesk', 'Inter'],
};

/** theme.fonts (and customFonts) for the reference's fonts, plus a note when not exact. */
export function fontsFromReference(f = {}) {
  const list = googleFontList();
  const heading = clean(f.heading), body = clean(f.body);
  const isGoogle = n => !!n && !!list?.[n];
  if (isGoogle(heading)) {
    const b = isGoogle(body) ? body : SERIF.test(`${body} ${f.bodyGeneric ?? ''}`) && !/sans/i.test(body) ? 'Source Serif 4' : 'Inter';
    // One of our own pairs already: use it.
    const pair = Object.entries(PAIR_FONTS).find(([, [d, t]]) => d === heading && t === b)?.[0];
    if (pair) return { fonts: pair, note: null };
    return { fonts: 'custom', customFonts: { display: heading, body: b },
      note: isGoogle(body) || !body ? null : `Their text font (${body}) is not a free Google font, so ${b} is used for text.` };
  }
  // Typewriter-style headings: a free monospace font says more than any of our pairs.
  if (heading && /mono|courier|typewriter/i.test(`${heading} ${f.headingGeneric ?? ''}`)) {
    const b = isGoogle(body) ? body : 'Inter';
    return { fonts: 'custom', customFonts: { display: 'IBM Plex Mono', body: b },
      note: `Their heading font (${heading}) is not a free Google font, so IBM Plex Mono (also typewriter-style) is used.` };
  }
  const pair = closestPair(heading, f.headingGeneric);
  return { fonts: pair, note: heading ? `Their heading font (${heading}) is not a free Google font, so the closest of ours is used.` : null };
}

// ---- layout ------------------------------------------------------------------

/** Big headlines when the reference's main headline is large for its window. */
export function typeFromReference(t) {
  if (typeof t?.h1 !== 'number') return null;
  return t.h1 / (t.width || 1440) >= 0.042 ? 'large' : 'regular';
}

export function cornersFromRadius(r = {}) {
  const px = r.card ?? r.button;
  if (r.pill || (typeof px === 'number' && px >= 14)) return 'round';
  if (typeof px !== 'number') return null;
  return px <= 3 ? 'sharp' : 'soft';
}

// ---- how close a restyle can get -------------------------------------------------

// Features of a reference that none of our design switches can make, with how much each
// one changes the look. Measured by Site Studio's browser tool (signals.structure).
const STRUCTURE = [
  [s => s.sideMenu, 'a menu down the side', 2],
  [s => s.darkPage, 'a dark page background', 2],
  [s => s.marquee, 'scrolling text', 1],
  [s => s.fullBleed >= 2, 'full-width pictures between sections', 1],
  [s => s.transparentHeader, 'the menu laid over the hero photo', 1],
  [s => s.imageShare >= 0.6, 'mostly pictures, little text', 1],
  [s => s.hugeType, 'extra-large type', 1],
  [s => s.video, 'video', 1],
];

/**
 * How closely a restyle can match the reference: { grade, missing }.
 * grade: 'close' (nothing missing), 'partial' or 'different' (3 points or more);
 * null when the measurements are from an older tool without structure.
 */
export function matchReport(signals) {
  const st = signals?.structure;
  if (!st || typeof st !== 'object') return null;
  const hits = STRUCTURE.filter(([test]) => { try { return !!test(st); } catch { return false; } });
  const points = hits.reduce((a, [, , w]) => a + w, 0);
  return { grade: points === 0 ? 'close' : points < 3 ? 'partial' : 'different', missing: hits.map(([, label]) => label) };
}

/**
 * A design for this site from a reference's measurements.
 * Returns { theme, notes } or throws when no readable palette could be made.
 */
export function themeFromReference(signals, current = {}, { keepColors = false, keepFonts = false } = {}) {
  const notes = [...(signals?.notes ?? [])];
  const look = { ...DEFAULT_LOOK, ...(current.look ?? {}) };
  const measured = { header: signals?.header, hero: signals?.hero, cards: signals?.cards, sections: signals?.sections,
    corners: cornersFromRadius(signals?.radius), headings: signals?.fonts?.headingUpper ? 'caps' : 'normal', type: typeFromReference(signals?.type) };
  for (const [dial, v] of Object.entries(measured)) if (DIALS[dial]?.includes(v)) look[dial] = v;

  const theme = { fonts: current.fonts, colors: { ...(current.colors ?? {}) }, look };
  if (current.customFonts) theme.customFonts = { ...current.customFonts };
  if (!keepFonts) {
    const f = fontsFromReference(signals?.fonts);
    theme.fonts = f.fonts;
    if (f.customFonts) theme.customFonts = f.customFonts; else delete theme.customFonts;
    if (f.note) notes.push(f.note);
  }

  const wanted = keepColors ? theme.colors : paletteFromReference(signals?.colors);
  // Try the measured hero first; if its colours cannot work there, the other heroes.
  for (const hero of [look.hero, ...DIALS.hero.filter(h => h !== look.hero)]) {
    const fit = readablePalette(wanted, { ...look, hero });
    if (!fit || (keepColors && fit.adjusted)) continue;
    if (hero !== look.hero) notes.push(`Their hero style does not work with these colours here, so a ${hero} hero is used.`);
    if (fit.adjusted) notes.push('Some colours were darkened slightly so text stays easy to read.');
    return { theme: { ...theme, colors: fit.colors, look: { ...look, hero } }, notes };
  }
  throw new Error('Could not make readable colours from that site.');
}
