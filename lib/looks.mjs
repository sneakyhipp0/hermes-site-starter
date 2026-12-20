// Ready-made looks and the remix generator. Plain JS so scripts/remix.mjs, the tests
// and Site Studio can all use it. A "theme" is content/site.json's theme: { fonts, colors, look }.
import { DEFAULT_LOOK, DIALS, FONTS, FONT_PAIRS } from './blocks.mjs';
import { colorErrors } from './content-check.mjs';
import { customFontLabel } from './google-fonts.mjs';

export const LOOKS = {
  classic: {
    label: 'Classic',
    about: 'Light and trustworthy: info bar, photo beside the headline, soft shadows, rounded corners.',
    fonts: 'jakarta-inter',
    look: { header: 'bar', hero: 'split', cards: 'raised', corners: 'round', sections: 'bands', headings: 'normal', type: 'regular' },
    colors: { brand: '#1d6a86', dark: '#0e2a36', action: '#b8461d', soft: '#e8f3f6', mist: '#f5f8f9', ink: '#14252c', highlight: '#f2b51d' },
  },
  bold: {
    label: 'Bold',
    about: 'Big and confident: dark full-width hero, big capital headlines, square corners.',
    fonts: 'oswald-source',
    look: { header: 'simple', hero: 'photo', cards: 'flat', corners: 'sharp', sections: 'bands', headings: 'caps', type: 'large' },
    colors: { brand: '#a3221b', dark: '#18181b', action: '#b3261e', soft: '#f4f4f5', mist: '#fafafa', ink: '#18181b', highlight: '#facc15' },
  },
  friendly: {
    label: 'Friendly',
    about: 'Warm and welcoming: cream page, centred logo and headline, tinted sections, serif headings.',
    fonts: 'fraunces-source',
    look: { header: 'centered', hero: 'centered', cards: 'raised', corners: 'round', sections: 'tinted', headings: 'normal', type: 'regular' },
    colors: { brand: '#2f6b4f', dark: '#16352a', action: '#b4410f', soft: '#e7f2eb', mist: '#f5faf6', ink: '#1c2b24', highlight: '#f6c453', paper: '#fcf9f2' },
  },
  clean: {
    label: 'Clean',
    about: 'Crisp and minimal: lots of white, big headlines, thin outlines and dividers, slightly rounded corners.',
    fonts: 'grotesk-inter',
    look: { header: 'simple', hero: 'split', cards: 'outlined', corners: 'soft', sections: 'clean', headings: 'normal', type: 'large' },
    colors: { brand: '#2952c4', dark: '#0f172a', action: '#1d4ed8', soft: '#eef2fb', mist: '#f8fafc', ink: '#1e293b', highlight: '#fde68a' },
  },
  trade: {
    label: 'Trade',
    about: 'Rugged and practical: brand-coloured hero band, condensed capital headings, square outlines.',
    fonts: 'barlow',
    look: { header: 'bar', hero: 'band', cards: 'outlined', corners: 'sharp', sections: 'bands', headings: 'caps', type: 'regular' },
    colors: { brand: '#2d5a27', dark: '#1b2a17', action: '#b14a0c', soft: '#ebf1e6', mist: '#f6f9f4', ink: '#1f2a1c', highlight: '#f2b51d' },
  },
};

export const DIAL_LABELS = {
  header: { bar: 'info bar header', simple: 'simple header', centered: 'centred header' },
  hero: { split: 'photo beside headline', photo: 'full-width dark hero', centered: 'centred headline', band: 'brand-colour hero band' },
  cards: { raised: 'shadowed cards', outlined: 'outlined cards', flat: 'flat cards' },
  corners: { round: 'rounded corners', soft: 'slightly rounded corners', sharp: 'square corners' },
  sections: { bands: 'alternating bands', tinted: 'tinted sections', clean: 'white sections with dividers' },
  headings: { normal: 'normal headings', caps: 'capital headings' },
  type: { regular: 'regular-size headlines', large: 'big headlines' },
};

/** Plain-English name of a theme's fonts. */
export const fontLabel = theme => (theme.fonts === 'custom' ? `${customFontLabel(theme.customFonts)} (Google Fonts)` : FONTS[theme.fonts] ?? theme.fonts);
const sameFonts = (a, b) => a.fonts === b.fonts && (a.fonts !== 'custom' || JSON.stringify(a.customFonts) === JSON.stringify(b.customFonts));
// Keeping the site's fonts carries its Google font names along.
const keepFontsOf = (current, theme) => (theme.fonts === 'custom' && current.customFonts ? { ...theme, customFonts: { ...current.customFonts } } : theme);

/** A plain-English summary of a theme, for Studio and the CLI. */
export function describe(theme) {
  const look = { ...DEFAULT_LOOK, ...(theme.look ?? {}) };
  return `${Object.entries(look).map(([k, v]) => DIAL_LABELS[k]?.[v] ?? v).join(', ')}; ${fontLabel(theme)}`;
}

/**
 * What a design would change compared with the one showing now, in short plain words,
 * e.g. ['full-width dark hero', 'square corners', 'Oswald + Source Sans fonts', 'new colours'].
 */
export function changes(current = {}, theme = {}) {
  const a = { ...DEFAULT_LOOK, ...(current.look ?? {}) };
  const b = { ...DEFAULT_LOOK, ...(theme.look ?? {}) };
  const out = Object.keys(DIALS).filter(d => a[d] !== b[d]).map(d => DIAL_LABELS[d]?.[b[d]] ?? `${d}: ${b[d]}`);
  if (theme.fonts && !sameFonts(theme, current)) out.push(`${fontLabel(theme).replace(/ \(.*\)$/, '')} fonts`);
  const paper = c => c?.paper ?? '#ffffff';
  if (theme.colors && paper(theme.colors) !== paper(current.colors)) out.push(paper(theme.colors) === '#ffffff' ? 'white page' : 'new page colour');
  const { paper: _a, ...ca } = theme.colors ?? {}, { paper: _b, ...cb } = current.colors ?? {};
  if (theme.colors && JSON.stringify(ca) !== JSON.stringify(cb)) out.push('new colours');
  return out;
}

/** The theme of a ready-made look, optionally keeping the site's own colors or fonts. */
export function lookTheme(id, current = {}, { keepColors = false, keepFonts = false } = {}) {
  const L = LOOKS[id];
  if (!L) throw new Error(`Unknown look "${id}". Known: ${Object.keys(LOOKS).join(', ')}.`);
  const theme = { fonts: keepFonts && current.fonts ? current.fonts : L.fonts, colors: keepColors && current.colors ? { ...current.colors } : { ...L.colors }, look: { ...L.look } };
  return keepFontsOf(current, keepColors ? fitLook(theme) : theme);
}

// ---- colors ----------------------------------------------------------------

const hsl = (h, s, l) => {
  s /= 100; l /= 100;
  const f = n => { const k = (n + h / 30) % 12; const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
};

/** A readable palette around a hue (0-360), with a call-button color from `accent`. Null if none passes. */
export function paletteFromHue(hue, accent, look = {}) {
  let bl = 34, al = 40;
  for (let i = 0; i < 12; i++, bl -= 2, al -= 2) {
    const colors = {
      brand: hsl(hue, 58, bl), dark: hsl(hue, 45, 13), action: hsl(accent, 72, al),
      soft: hsl(hue, 45, 93), mist: hsl(hue, 30, 97.5), ink: hsl(hue, 25, 14), highlight: hsl(45, 92, 62),
    };
    if (!colorErrors(colors, look).length) return colors;
  }
  return null;
}

// Keep the colors; if the look needs something they can't do (e.g. a photo hero), change that dial.
function fitLook(theme) {
  if (!colorErrors(theme.colors, theme.look).length) return theme;
  for (const hero of DIALS.hero) {
    const look = { ...theme.look, hero };
    if (!colorErrors(theme.colors, look).length) return { ...theme, look };
  }
  return theme; // the colors themselves fail: the content check will say why
}

// ---- remix ------------------------------------------------------------------

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Colors only: the layout and fonts stay exactly as they are.
function colorRemix(current, r, count) {
  const look = { ...DEFAULT_LOOK, ...(current.look ?? {}) };
  const bases = shuffle(r, Object.keys(LOOKS));
  const out = [];
  const seen = new Set([JSON.stringify(current.colors)]);
  for (let i = 0, tries = 0; out.length < count && tries < count * 30; tries++, i++) {
    // Mostly fresh palettes; now and then a ready-made look's colors.
    const fromLook = r() < 0.3 ? LOOKS[bases[i % bases.length]] : null;
    const colors = fromLook ? { ...fromLook.colors } : paletteFromHue(Math.floor(r() * 360), pick(r, [12, 18, 24, 150, 205, 350]), look);
    if (!colors || colorErrors(colors, look).length || seen.has(JSON.stringify(colors))) continue;
    seen.add(JSON.stringify(colors));
    const theme = keepFontsOf(current, { fonts: current.fonts, colors, look: { ...(current.look ?? {}) } });
    out.push({ name: fromLook ? `${fromLook.label} colours` : 'New colours', about: describe(theme), theme, changes: changes(current, theme) });
  }
  return out;
}

/**
 * `count` different design options for a site. Each starts from a different ready-made look,
 * changes a couple of its dials, and (unless kept) picks new fonts and colors. Every option
 * passes the same readability checks as the content file.
 * only: 'colors' changes just the colors; 'layout' just the layout dials (colors and fonts stay).
 */
export function remix(current, { count = 3, seed = Date.now(), keepColors = false, keepFonts = false, only } = {}) {
  const r = rng(seed);
  if (only === 'colors') return colorRemix(current, r, count);
  if (only === 'layout') { keepColors = true; keepFonts = true; }
  else if (only) throw new Error(`"only" must be colors or layout, not "${only}".`);
  const heroes = shuffle(r, DIALS.hero);
  const bases = shuffle(r, Object.keys(LOOKS));
  const currentLook = { ...DEFAULT_LOOK, ...(current.look ?? {}) };
  const out = [];
  for (let i = 0, tries = 0; out.length < count && tries < count * 20; tries++, i++) {
    const base = LOOKS[bases[i % bases.length]];
    const look = { ...base.look, hero: heroes[out.length % heroes.length] };
    for (const dial of shuffle(r, Object.keys(DIALS).filter(d => d !== 'hero')).slice(0, 2)) look[dial] = pick(r, DIALS[dial]);
    const fonts = keepFonts && current.fonts ? current.fonts : (r() < 0.6 ? base.fonts : pick(r, FONT_PAIRS));
    let colors;
    if (keepColors && current.colors) colors = { ...current.colors };
    else if (r() < 0.5) colors = { ...base.colors };
    else colors = paletteFromHue(Math.floor(r() * 360), pick(r, [12, 18, 24, 150, 205, 350])) ?? { ...base.colors };
    const theme = keepFontsOf(current, fitLook({ fonts, colors, look }));
    if (colorErrors(theme.colors, theme.look).length) continue;
    if (same({ ...DEFAULT_LOOK, ...theme.look }, currentLook) && sameFonts(theme, current)) continue;
    if (out.some(o => same(o.theme.look, theme.look))) continue;
    out.push({ name: `${base.label} remix`, about: describe(theme), theme, changes: changes(current, theme) });
  }
  return out;
}
