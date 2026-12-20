#!/usr/bin/env node
// Change a site's design: ready-made looks, random remixes, undo. Site Studio's
// "Remix design" button runs this; it works the same by hand.
//   node scripts/remix.mjs                      what the site looks like now
//   node scripts/remix.mjs --looks              the ready-made looks
//   node scripts/remix.mjs --suggest [--count 3] [--keep-colors] [--keep-fonts] [--only colors|layout] [--seed N]
//   node scripts/remix.mjs --look bold [--keep-colors] [--keep-fonts]
//   node scripts/remix.mjs --apply '<theme JSON>'
//   node scripts/remix.mjs --from-reference <measurements.json> [--keep-colors] [--keep-fonts]
//                                               a design based on another website's style
//   node scripts/remix.mjs --undo               back to the design before the first change
//   node scripts/remix.mjs --keep               forget the undo point (the design is chosen)
// After Site Studio's "Rebuild to match" (design/rebuilt.json), the layout is hand-built:
// remixes then change only colours and fonts, and the layout dials stay as they are.
// Add --json for machine-readable output. Only theme (fonts, customFonts, colors, look),
// lib/fonts.ts and lib/fonts/custom.ts change.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONTS, FONT_PAIRS } from '../lib/blocks.mjs';
import { checkContent } from '../lib/content-check.mjs';
import { customFontFile, fontsIndexFile } from '../lib/google-fonts.mjs';
import { DIAL_LABELS, LOOKS, changes, describe, lookTheme, remix } from '../lib/looks.mjs';
import { matchReport, themeFromReference } from '../lib/reference.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** design/rebuilt.json ({ from, at, parts }) when the layout was rebuilt, else null. */
export function rebuiltInfo(root = ROOT) {
  const f = join(root, 'design/rebuilt.json');
  if (!existsSync(f)) return null;
  try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return { from: null }; }
}

/** An option with the site's own layout dials kept (rebuilt sites). */
function lockLayout(option, current) {
  const theme = { ...option.theme, look: { ...(current.look ?? {}) } };
  return { ...option, theme, about: describe(theme), changes: changes(current, theme) };
}

export function readTheme(root = ROOT) {
  return JSON.parse(readFileSync(join(root, 'content/site.json'), 'utf8')).theme;
}

/** Write a theme into content/site.json and lib/fonts.ts, after checking it. Saves an undo point first. */
export function applyTheme(theme, root = ROOT) {
  const file = join(root, 'content/site.json');
  const content = JSON.parse(readFileSync(file, 'utf8'));
  // A rebuilt layout keeps its dials whatever the design asks for.
  const look = rebuiltInfo(root) ? content.theme.look : theme.look;
  const next = { ...content, theme: { ...content.theme, fonts: theme.fonts, colors: { ...theme.colors }, look: { ...(look ?? {}) } } };
  const custom = next.theme.fonts === 'custom';
  if (custom) next.theme.customFonts = { ...theme.customFonts };
  else delete next.theme.customFonts;
  if (!custom && (!FONT_PAIRS.includes(next.theme.fonts) || !existsSync(join(root, `lib/fonts/${next.theme.fonts}.ts`))))
    throw new Error(`Font pair "${next.theme.fonts}" is not available in this site.`);
  // Only problems the theme causes count; the rest of the content may still be in progress.
  const before = new Set(checkContent(content).errors);
  const added = checkContent(next).errors.filter(e => !before.has(e));
  if (added.length) throw new Error(`That design does not pass the checks:\n- ${added.join('\n- ')}`);
  const undo = join(root, '.remix-undo.json');
  if (!existsSync(undo)) writeFileSync(undo, JSON.stringify(content.theme, null, 2) + '\n');
  // Write both files in full beside the originals, then swap them in, so a failure
  // can never leave a half-written content file. If the second swap fails, put the first back.
  const fontsFile = join(root, 'lib/fonts.ts');
  const customFile = join(root, 'lib/fonts/custom.ts');
  const read = f => (existsSync(f) ? readFileSync(f, 'utf8') : null);
  const oldFonts = read(fontsFile), oldCustom = read(customFile);
  writeFileSync(file + '.tmp', JSON.stringify(next, null, 2) + '\n');
  writeFileSync(fontsFile + '.tmp', fontsIndexFile(next.theme));
  if (custom) writeFileSync(customFile + '.tmp', customFontFile(next.theme.customFonts));
  try {
    if (custom) renameSync(customFile + '.tmp', customFile);
    renameSync(fontsFile + '.tmp', fontsFile);
    renameSync(file + '.tmp', file);
  } catch (e) {
    // Put the font files back the way they were.
    if (oldFonts !== null) writeFileSync(fontsFile, oldFonts);
    if (custom) { if (oldCustom !== null) writeFileSync(customFile, oldCustom); else rmSync(customFile, { force: true }); }
    for (const f of [file, fontsFile, customFile]) rmSync(f + '.tmp', { force: true });
    throw e;
  }
  // Back on a ready-made pair: the Google font file is no longer used.
  if (!custom) rmSync(customFile, { force: true });
  return next.theme;
}

export function undo(root = ROOT) {
  const f = join(root, '.remix-undo.json');
  if (!existsSync(f)) throw new Error('Nothing to undo.');
  const theme = applyTheme(JSON.parse(readFileSync(f, 'utf8')), root);
  rmSync(f);
  return theme;
}

export function keep(root = ROOT) { rmSync(join(root, '.remix-undo.json'), { force: true }); }
export const canUndo = (root = ROOT) => existsSync(join(root, '.remix-undo.json'));

// CLI
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = f => args.includes(f);
  const val = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
  const json = flag('--json');
  const opts = { keepColors: flag('--keep-colors'), keepFonts: flag('--keep-fonts') };
  const show = (theme, label = 'Design') => (json ? { theme, about: describe(theme), canUndo: canUndo() } : `${label}: ${describe(theme)}`);
  try {
    let out;
    if (flag('--looks')) {
      const current = readTheme();
      out = Object.entries(LOOKS).map(([id, L]) => {
        const theme = lookTheme(id, current, opts);
        const o = { id, name: L.label, about: L.about, theme, changes: changes(current, theme) };
        return rebuiltInfo() ? lockLayout(o, current) : o;
      });
      if (!json) out = out.map(o => `${o.id.padEnd(9)} ${o.name}: ${o.about}`).join('\n');
    } else if (flag('--suggest')) {
      const seed = val('--seed') ? Number(val('--seed')) : Date.now();
      const current = readTheme();
      if (rebuiltInfo()) {
        if (val('--only') === 'layout') throw new Error('The layout of this site was rebuilt by hand, so only colours and fonts can be remixed.');
        const seen = new Set([JSON.stringify(current)]);
        out = remix(current, { ...opts, seed, count: Number(val('--count') ?? 3) * 3, only: val('--only') })
          .map(o => lockLayout(o, current)).filter(o => o.changes.length && !seen.has(JSON.stringify(o.theme)) && seen.add(JSON.stringify(o.theme)))
          .slice(0, Number(val('--count') ?? 3));
      } else out = remix(current, { ...opts, seed, count: Number(val('--count') ?? 3), only: val('--only') });
      if (!json) out = out.map((o, i) => `${i + 1}. ${o.name} (changes: ${o.changes.join(', ') || 'nothing'})\n   ${o.about}\n   ${JSON.stringify(o.theme)}`).join('\n');
    } else if (val('--from-reference')) {
      // Measurements of a reference site (from Site Studio's browser tool) -> a design for this site.
      const signals = JSON.parse(readFileSync(val('--from-reference'), 'utf8'));
      const current = readTheme();
      const { theme, notes } = themeFromReference(signals, current, opts);
      let host = signals.url; try { host = new URL(signals.url).hostname.replace(/^www\./, ''); } catch {}
      const match = matchReport(signals);
      out = { name: `From ${host}`, theme, about: describe(theme), changes: changes(current, theme), notes, match };
      if (rebuiltInfo()) out = lockLayout(out, current);
      const matchLine = match ? `\n   Match: ${match.grade}${match.missing.length ? ` (our template can't do: ${match.missing.join(', ')})` : ''}` : '';
      if (!json) out = `${out.name} (changes: ${out.changes.join(', ') || 'nothing'})\n   ${out.about}${notes.map(n => `\n   Note: ${n}`).join('')}${matchLine}\n   ${JSON.stringify(theme)}`;
    } else if (val('--look')) {
      out = show(applyTheme(lookTheme(val('--look'), readTheme(), opts)), 'Applied');
    } else if (val('--apply')) {
      const v = val('--apply');
      out = show(applyTheme(JSON.parse(existsSync(v) ? readFileSync(v, 'utf8') : v)), 'Applied');
    } else if (flag('--undo')) {
      out = show(undo(), 'Back to');
    } else if (flag('--keep')) {
      keep(); out = json ? { ok: true } : 'Kept. (No undo point any more.)';
    } else {
      // Studio uses the labels to say what each option would change against the design showing now.
      out = json ? { ...show(readTheme()), labels: { dials: DIAL_LABELS, fonts: FONTS }, rebuilt: rebuiltInfo() } : show(readTheme());
    }
    console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 2));
  } catch (e) {
    if (json) console.log(JSON.stringify({ error: e.message })); else console.error(e.message);
    process.exit(1);
  }
}
