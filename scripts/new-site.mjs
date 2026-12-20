#!/usr/bin/env node
// Make a new client site from Site Studio's New-site wizard answers.
//   node scripts/new-site.mjs <answers.json> <new-folder> [--files <folder with uploaded files>] [--json]
// answers.json: { name, trade, phone, textable, email, city, region, areas[], services[], blocks[],
//   look, since, hours, license{label,number}, freeEstimates, domain, contactName, legalName,
//   logo: "file.png", logoColors: ["#hex", ...], photos: [{ file, alt }] }
// Uploaded files are copied into public/images of the new site. Prints what was made.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colorErrors } from '../lib/content-check.mjs';
import { specFromIntake } from '../lib/intake.mjs';
import { paletteFromHue } from '../lib/looks.mjs';
import { placePhotos } from '../lib/photos.mjs';
import { assemble } from './assemble.mjs';

// No SVG uploads: an SVG can carry script that would run on the client's site.
const IMAGE = /^\.(png|jpe?g|webp|avif)$/i;
// Windows cannot have files named like devices (con.png, aux.jpg…).
const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/;
const safeName = (f, i) => {
  let stem = String(basename(f)).toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || `image-${i}`;
  if (RESERVED.test(stem)) stem = `image-${stem}`;
  return `${stem}${extname(f).toLowerCase()}`;
};

function hueOf(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return { h: 0, s: 0 };
  const l = (max + min) / 2, s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round((h * 60 + 360) % 360), s };
}

/** A readable palette from the logo's colours (most colourful one = brand, another = call buttons). */
export function paletteFromLogo(colors, look) {
  const hues = (colors ?? []).filter(c => /^#[0-9a-f]{6}$/i.test(c)).map(hueOf).filter(x => x.s > 0.25);
  if (!hues.length) return null;
  const brand = hues[0].h;
  const other = hues.find(x => Math.min(Math.abs(x.h - brand), 360 - Math.abs(x.h - brand)) > 40);
  const accent = other ? other.h : (brand + 180) % 360;
  const p = paletteFromHue(brand, accent, look);
  return p && !colorErrors(p, look).length ? p : null;
}

/** A square SVG icon: the first letter of the name, white on the brand colour. */
export function monogram(name, color) {
  const letter = (String(name).match(/[A-Za-z0-9]/)?.[0] ?? 'S').toUpperCase();
  const fill = /^#[0-9a-f]{6}$/i.test(color) ? color : '#1d6a86';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${fill}"/>`
    + `<text x="32" y="44" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="700" text-anchor="middle" fill="#ffffff">${letter}</text></svg>
`;
}

export function newSite(answers, outDir, { files } = {}) {
  const { spec, questions } = specFromIntake(answers);
  const copies = [], names = new Set();
  const take = (file, i) => {
    if (!files || !file || !IMAGE.test(extname(file))) return null;
    const src = join(files, basename(file));
    if (!existsSync(src)) return null;
    let name = safeName(file, i);
    // Two uploads must never land on the same name (a photo would replace the logo).
    for (let n = 2; names.has(name); n++) name = safeName(file, i).replace(/(\.[a-z0-9]+)$/, `-${n}$1`);
    names.add(name);
    copies.push([src, name]);
    return `/images/${name}`;
  };
  const logo = take(answers.logo, 0);
  if (logo) spec.business.logo = logo;
  const describe = n => `[[ASK: describe photo ${n} in a few words]]`;
  // group: the section the photo was in on their old website ("Timber photos"), used to put it on that service's page.
  const photos = (answers.photos ?? []).map((p, i) => ({ src: take(p.file, i + 1), alt: String(p.alt ?? '').trim() || describe(i + 1), group: String(p.group ?? '').trim() })).filter(p => p.src);
  placePhotos(spec, photos);
  const palette = paletteFromLogo(answers.logoColors, spec.theme.look);
  if (palette) spec.theme.colors = palette;

  const result = assemble(spec, outDir);
  if (copies.length) {
    mkdirSync(join(result.out, 'public/images'), { recursive: true });
    for (const [src, name] of copies) copyFileSync(src, join(result.out, 'public/images', name));
  }
  // The browser-tab icon: the logo when it is a format Next.js uses for icons, else the
  // business's first letter on its brand colour.
  const logoExt = logo ? extname(logo).toLowerCase() : '';
  if (['.png', '.jpg', '.jpeg'].includes(logoExt)) {
    copyFileSync(join(result.out, 'public', logo), join(result.out, 'app', `icon${logoExt === '.jpeg' ? '.jpg' : logoExt}`));
  } else writeFileSync(join(result.out, 'app/icon.svg'), monogram(spec.business.name, spec.theme.colors.brand));
  return { out: result.out, questions: result.asks.length || questions, asks: result.asks, blocks: spec.blocks, paletteFromLogo: !!palette };
}

// CLI
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const fi = args.indexOf('--files');
  const files = fi >= 0 ? args[fi + 1] : undefined;
  const [answersPath, outDir] = args.filter((x, i) => !x.startsWith('--') && (fi < 0 || i !== fi + 1));
  try {
    if (!answersPath || !outDir) throw new Error('Usage: node scripts/new-site.mjs <answers.json> <new-folder> [--files <folder>] [--json]');
    const out = newSite(JSON.parse(readFileSync(answersPath, 'utf8')), outDir, { files });
    console.log(json ? JSON.stringify(out) : `Made ${out.out} (${out.questions} owner questions open).`);
  } catch (e) {
    if (json) console.log(JSON.stringify({ error: e.message })); else console.error(e.message);
    process.exit(1);
  }
}
