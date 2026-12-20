import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, colorErrors } from '../lib/content-check.mjs';
import { customFontFile } from '../lib/google-fonts.mjs';
import { LOOKS, lookTheme } from '../lib/looks.mjs';
import { PAIR_FONTS, cornersFromRadius, fontsFromReference, themeFromReference } from '../lib/reference.mjs';
import { applyTheme, undo } from '../scripts/remix.mjs';

const root = new URL('../', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content/site.json', root), 'utf8'));
const withTheme = theme => ({ ...structuredClone(content), theme });

// Made-up measurements in the shape Site Studio's browser tool produces.
const roofer = {
  url: 'https://www.example-roofing.test/', header: 'bar', hero: 'photo', cards: 'outlined', sections: 'tinted',
  radius: { button: 2, card: 0, pill: false },
  fonts: { heading: 'Bebas Neue', headingGeneric: 'sans-serif', body: 'Open Sans', bodyGeneric: 'sans-serif', headingUpper: true },
  colors: { page: '#ffffff', text: '#1a1a1a', header: '#c0392b', headings: '#1a1a1a', links: ['#c0392b'],
    buttons: [{ bg: '#f39c12', text: '#ffffff', area: 9000 }, { bg: '#c0392b', text: '#ffffff', area: 4000 }],
    sections: ['#ffffff', '#fbeee6', '#fbeee6'], footer: '#111111', darkest: '#111111' },
  notes: ['Side menu (our sites use a menu across the top).'],
};

test('a reference site becomes a readable design with its layout, fonts and colours', () => {
  const { theme, notes } = themeFromReference(roofer, content.theme);
  assert.deepEqual(theme.look, { header: 'bar', hero: 'photo', cards: 'outlined', corners: 'sharp', sections: 'tinted', headings: 'caps', type: content.theme.look?.type ?? 'regular' });
  assert.equal(theme.fonts, 'custom');
  assert.deepEqual(theme.customFonts, { display: 'Bebas Neue', body: 'Open Sans' });
  assert.equal(theme.colors.dark, '#111111');
  assert.equal(theme.colors.ink, '#1a1a1a');
  // Red brand from the header; the orange call button had to be darkened to carry white text.
  assert.ok(theme.colors.brand.startsWith('#'), theme.colors.brand);
  assert.notEqual(theme.colors.action, '#f39c12');
  assert.ok(notes.some(n => /darkened/.test(n)));
  assert.ok(notes.some(n => /Side menu/.test(n)), 'what could not be matched is passed on');
  assert.deepEqual(checkContent(withTheme(theme)).errors, []);
});

test('random measurements always give a design that passes the checks, or a clear refusal', () => {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const hex = () => '#' + Array.from({ length: 3 }, () => Math.floor(r() * 256).toString(16).padStart(2, '0')).join('');
  const one = list => list[Math.floor(r() * list.length)];
  let made = 0;
  for (let i = 0; i < 400; i++) {
    const s = {
      url: 'https://x.test/', header: one(['bar', 'simple', 'centered', 'weird', undefined]), hero: one(['photo', 'split', 'band', 'centered', null]),
      cards: one(['raised', 'outlined', 'flat', null]), sections: one(['bands', 'tinted', 'clean', null]),
      radius: { button: one([0, 4, 9999, null]), card: one([0, 8, 24, null]), pill: r() < 0.3 },
      fonts: { heading: one(['Montserrat', 'Helvetica Neue', 'Lora', '', 'Oswald']), body: one(['Inter', 'Arial', '']), headingUpper: r() < 0.3 },
      colors: { page: hex(), text: hex(), header: hex(), headings: hex(), links: [hex(), hex()], buttons: [{ bg: hex(), area: 5 }, { bg: hex(), area: 9 }], sections: [hex(), hex()], footer: hex(), darkest: hex() },
    };
    try {
      const { theme } = themeFromReference(s, content.theme);
      assert.deepEqual(checkContent(withTheme(theme)).errors, [], JSON.stringify(s));
      made++;
    } catch (e) { assert.match(e.message, /Could not make readable colours/); }
  }
  assert.ok(made > 380, `most measurements give a design (${made}/400)`);
});

test('a site with no strong colours still gets a calm, readable palette', () => {
  const plain = { url: 'https://plain.test/', fonts: {}, colors: { page: '#ffffff', text: '#222222', buttons: [], links: [], sections: [] } };
  const { theme } = themeFromReference(plain, content.theme);
  assert.deepEqual(colorErrors(theme.colors, theme.look), []);
});

test('fonts: Google fonts are used as they are, our own pairs are recognised, others get the closest pair', () => {
  assert.deepEqual(fontsFromReference({ heading: 'Plus Jakarta Sans', body: 'Inter' }), { fonts: 'jakarta-inter', note: null });
  assert.equal(fontsFromReference({ heading: '"Playfair Display", serif', body: 'Lato' }).customFonts.display, 'Playfair Display');
  const paid = fontsFromReference({ heading: 'Proxima Nova Condensed', body: 'Proxima Nova' });
  assert.equal(paid.fonts, 'oswald-source');
  assert.match(paid.note, /not a free Google font/);
  assert.equal(fontsFromReference({ heading: 'Georgia', headingGeneric: 'serif' }).fonts, 'fraunces-source');
  const textNotGoogle = fontsFromReference({ heading: 'Montserrat', body: 'Helvetica Neue' });
  assert.deepEqual(textNotGoogle.customFonts, { display: 'Montserrat', body: 'Inter' });
});

test('our ready-made pairs are described with the fonts their files load', () => {
  for (const [pair, [display, body]] of Object.entries(PAIR_FONTS)) {
    const src = readFileSync(new URL(`lib/fonts/${pair}.ts`, root), 'utf8');
    assert.match(src, new RegExp(`display = ${display.replace(/ /g, '_')}\\(`), pair);
    assert.match(src, new RegExp(`body = ${body.replace(/ /g, '_')}\\(`), pair);
  }
});

test('corners follow the buttons and cards', () => {
  assert.equal(cornersFromRadius({ button: 9999, pill: true }), 'round');
  assert.equal(cornersFromRadius({ button: 6 }), 'soft');
  assert.equal(cornersFromRadius({ button: 2, card: 0 }), 'sharp');
  assert.equal(cornersFromRadius({}), null);
});

test('keeping our colours and fonts takes only the layout from the reference', () => {
  const current = lookTheme('friendly');
  const { theme } = themeFromReference(roofer, current, { keepColors: true, keepFonts: true });
  assert.deepEqual(theme.colors, current.colors);
  assert.equal(theme.fonts, current.fonts);
  assert.equal(theme.look.cards, 'outlined');
});

test('a design with Google fonts can be applied and undone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ref-'));
  try {
    mkdirSync(join(dir, 'content')); mkdirSync(join(dir, 'lib'));
    cpSync(fileURLToPath(new URL('content/site.json', root)), join(dir, 'content/site.json'));
    cpSync(fileURLToPath(new URL('lib/fonts', root)), join(dir, 'lib/fonts'), { recursive: true });
    const { theme } = themeFromReference(roofer, content.theme);
    applyTheme(theme, dir);
    assert.match(readFileSync(join(dir, 'lib/fonts.ts'), 'utf8'), /fonts\/custom'/);
    assert.equal(readFileSync(join(dir, 'lib/fonts/custom.ts'), 'utf8'), customFontFile(theme.customFonts));
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8')).theme.customFonts, theme.customFonts);
    // Going back to a ready-made pair drops customFonts from the content.
    applyTheme(lookTheme('clean'), dir);
    assert.equal(JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8')).theme.customFonts, undefined);
    assert.ok(!existsSync(join(dir, 'lib/fonts/custom.ts')), 'the unused Google font file is removed');
    undo(dir);
    assert.match(readFileSync(join(dir, 'lib/fonts.ts'), 'utf8'), new RegExp(`fonts/${content.theme.fonts}'`));
    // Refused: a font that is not on Google Fonts.
    assert.throws(() => applyTheme({ ...theme, customFonts: { display: 'Comic Sans MS', body: 'Inter' } }, dir), /not a Google font/);
    assert.ok(!existsSync(join(dir, 'lib/fonts/custom.ts.tmp')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the remix tool turns a measurements file into a design (what Site Studio runs)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'refcli-'));
  try {
    const f = join(dir, 'signals.json');
    writeFileSync(f, JSON.stringify(roofer));
    const out = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('scripts/remix.mjs', root)), '--from-reference', f, '--json'], { encoding: 'utf8' }));
    assert.equal(out.name, 'From example-roofing.test');
    // A site whose layout was rebuilt by hand keeps its own layout dials.
    if (existsSync(fileURLToPath(new URL('design/rebuilt.json', root)))) assert.deepEqual(out.theme.look, content.theme.look ?? {});
    else assert.equal(out.theme.look.headings, 'caps');
    assert.ok(Array.isArray(out.changes));
    assert.ok(out.notes.length >= 1);
    assert.equal(out.theme.fonts, 'custom');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('ready-made looks are untouched by reference support', () => {
  for (const id of Object.keys(LOOKS)) assert.notEqual(lookTheme(id).fonts, 'custom');
});

test('the match grade says how close a restyle can get, and what our template cannot do', async () => {
  const { matchReport } = await import('../lib/reference.mjs');
  const plain = { sideMenu: false, darkPage: false, marquee: false, fullBleed: 0, transparentHeader: false, imageShare: 0.3, hugeType: false, video: false };
  assert.equal(matchReport({}), null, 'older measurements: no grade');
  assert.deepEqual(matchReport({ structure: plain }), { grade: 'close', missing: [] });
  assert.deepEqual(matchReport({ structure: { ...plain, marquee: true } }), { grade: 'partial', missing: ['scrolling text'] });
  const far = matchReport({ structure: { ...plain, darkPage: true, video: true } });
  assert.equal(far.grade, 'different');
  assert.deepEqual(far.missing, ['a dark page background', 'video']);
});

test('after a Rebuild to match, designs change colours and fonts but never the hand-built layout', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rebuilt-'));
  try {
    mkdirSync(join(dir, 'content')); mkdirSync(join(dir, 'lib')); mkdirSync(join(dir, 'design'));
    cpSync(fileURLToPath(new URL('content/site.json', root)), join(dir, 'content/site.json'));
    cpSync(fileURLToPath(new URL('lib/fonts', root)), join(dir, 'lib/fonts'), { recursive: true });
    writeFileSync(join(dir, 'design/rebuilt.json'), JSON.stringify({ from: 'https://example.test/', parts: ['home', 'header', 'footer'] }));
    const before = JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8')).theme;
    const after = applyTheme(lookTheme('bold'), dir);
    assert.deepEqual(after.look ?? {}, before.look ?? {}, 'layout dials kept');
    assert.equal(after.fonts, 'oswald-source', 'fonts still change');
    assert.deepEqual(after.colors, LOOKS.bold.colors, 'colours still change');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
