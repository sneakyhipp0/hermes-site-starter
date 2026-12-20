// Any free Google font can be used, not only the ready-made pairs: theme.fonts = 'custom' and
// theme.customFonts = { display, body } with Google font family names. The font file is
// lib/fonts/custom.ts, written by scripts/remix.mjs and the assemble script from these names.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let data;
/** Next's own list of Google fonts, or null when next is not installed (then names are not checked). */
export function googleFontList() {
  if (data === undefined) {
    try { data = require('next/dist/compiled/@next/font/dist/google/font-data.json'); } catch { data = null; }
  }
  return data;
}

const NAME = /^[A-Za-z][A-Za-z0-9 ]{0,60}$/;

/** Problems with a customFonts value ([] when fine). */
export function customFontErrors(custom) {
  if (!custom || typeof custom !== 'object') return ['theme.customFonts must be { "display": "<Google font>", "body": "<Google font>" } when theme.fonts is "custom".'];
  const list = googleFontList();
  const out = [];
  for (const k of ['display', 'body']) {
    const name = custom[k];
    if (typeof name !== 'string' || !NAME.test(name)) out.push(`theme.customFonts.${k} must be a Google font name.`);
    else if (list && !list[name]) out.push(`theme.customFonts.${k} "${name}" is not a Google font.`);
  }
  return out;
}

/** Plain-English name of a custom pair. */
export const customFontLabel = c => (c?.display === c?.body ? `${c?.display}` : `${c?.display} + ${c?.body}`);

const fn = name => name.replace(/ /g, '_');

// Weights to load. Variable fonts need none; others get the heaviest few (headings) or regular and bold (text).
function options(name, role) {
  const info = googleFontList()?.[name];
  const subsets = info?.subsets?.includes('latin') ? ['latin'] : (info?.subsets?.slice(0, 1) ?? ['latin']);
  const parts = [`subsets: ${JSON.stringify(subsets)}`];
  const weights = (info?.weights ?? ['400', '700']).filter(w => w !== 'variable');
  if (!info?.weights?.includes('variable')) {
    const want = role === 'display' ? ['600', '700', '800'] : ['400', '600', '700'];
    let pick = weights.filter(w => want.includes(w));
    if (!pick.length) pick = role === 'display' ? weights.slice(-2) : weights.filter(w => Number(w) <= 500).slice(-1);
    if (!pick.length) pick = weights.slice(0, 1);
    parts.push(`weight: ${JSON.stringify(pick)}`);
  }
  parts.push(`variable: '--font-${role}'`, `display: 'swap'`);
  return `{ ${parts.join(', ')} }`;
}

/** The source of lib/fonts/custom.ts for a customFonts value. */
export function customFontFile(custom) {
  const errors = customFontErrors(custom);
  if (errors.length) throw new Error(errors.join(' '));
  const names = [...new Set([custom.display, custom.body])];
  return `// Fonts chosen from Google Fonts (theme.customFonts in content/site.json). Written by scripts/remix.mjs.
import { ${names.map(fn).sort().join(', ')} } from 'next/font/google';

export const display = ${fn(custom.display)}(${options(custom.display, 'display')});
export const body = ${fn(custom.body)}(${options(custom.body, 'body')});
`;
}

/** The source of lib/fonts.ts for a theme. */
export const fontsIndexFile = theme =>
  `// The font pair named by theme.fonts in content/site.json (a test checks they match).\nexport { display, body } from './fonts/${theme.fonts}';\n`;
