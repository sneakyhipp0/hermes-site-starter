import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LOOK, DIALS, FONT_PAIRS } from '../lib/blocks.mjs';
import { checkContent, colorErrors } from '../lib/content-check.mjs';
import { LOOKS, changes, lookTheme, paletteFromHue, remix } from '../lib/looks.mjs';
import { applyTheme, canUndo, undo } from '../scripts/remix.mjs';

const root = new URL('../', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content/site.json', root), 'utf8'));
const withTheme = theme => ({ ...structuredClone(content), theme });

test('every ready-made look passes the content checks', () => {
  for (const id of Object.keys(LOOKS)) assert.deepEqual(checkContent(withTheme(lookTheme(id))).errors, [], id);
});

test('every dial value and font pair is used by at least one look or is reachable by remix', () => {
  for (const f of FONT_PAIRS) assert.ok(existsSync(new URL(`lib/fonts/${f}.ts`, root)), f);
  for (const [dial, values] of Object.entries(DIALS)) assert.equal(DEFAULT_LOOK[dial], values[0]);
  // After a Rebuild to match the layout dials are locked, so the hand-built styles need not cover them.
  if (existsSync(new URL('design/rebuilt.json', root))) return;
  const css = readFileSync(new URL('app/globals.css', root), 'utf8');
  for (const d of ['corners', 'cards', 'sections', 'headings'])
    for (const v of DIALS[d].slice(1)) assert.match(css, new RegExp(`data-${d}='${v}'`), `${d}=${v} has styles`);
});

test('remix gives distinct options that all pass, for many seeds', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const opts = remix(content.theme, { seed });
    assert.equal(opts.length, 3, `seed ${seed}`);
    assert.equal(new Set(opts.map(o => JSON.stringify(o.theme.look))).size, 3);
    assert.equal(new Set(opts.map(o => o.theme.look.hero)).size, 3, 'each option has its own hero');
    for (const o of opts) assert.deepEqual(checkContent(withTheme(o.theme)).errors, [], `seed ${seed}: ${o.about}`);
  }
});

test('remix can keep the site\'s own colors and fonts', () => {
  for (const o of remix(content.theme, { seed: 5, keepColors: true, keepFonts: true })) {
    assert.deepEqual(o.theme.colors, content.theme.colors);
    assert.equal(o.theme.fonts, content.theme.fonts);
  }
});

test('"only colours" changes just the colours and "only layout" just the layout, for many seeds', () => {
  const sites = [content.theme, lookTheme('bold'), lookTheme('trade')];
  for (const current of sites) for (let seed = 1; seed <= 40; seed++) {
    const colorOpts = remix(current, { seed, only: 'colors' });
    assert.equal(colorOpts.length, 3, `colours, seed ${seed}`);
    assert.equal(new Set(colorOpts.map(o => JSON.stringify(o.theme.colors))).size, 3, 'three different palettes');
    for (const o of colorOpts) {
      assert.deepEqual(o.theme.look, current.look ?? {}, 'layout untouched');
      assert.equal(o.theme.fonts, current.fonts, 'fonts untouched');
      assert.notDeepEqual(o.theme.colors, current.colors);
      assert.ok(o.changes.includes('new colours') && o.changes.every(c => /colours|page/.test(c)), o.changes.join(', '));
      assert.deepEqual(checkContent(withTheme(o.theme)).errors, [], `colours, seed ${seed}`);
    }
    const layoutOpts = remix(current, { seed, only: 'layout' });
    assert.equal(layoutOpts.length, 3, `layout, seed ${seed}`);
    for (const o of layoutOpts) {
      assert.deepEqual(o.theme.colors, current.colors, 'colours untouched');
      assert.equal(o.theme.fonts, current.fonts, 'fonts untouched');
      assert.ok(o.changes.length > 0 && !o.changes.includes('new colours'), o.changes.join(', '));
      assert.deepEqual(checkContent(withTheme(o.theme)).errors, [], `layout, seed ${seed}`);
    }
  }
  assert.throws(() => remix(content.theme, { only: 'sparkle' }), /colors or layout/);
});

test('each option says what it would change compared with the design showing now', () => {
  const now = lookTheme('classic');
  assert.deepEqual(changes(now, now), []);
  assert.deepEqual(changes(now, { ...now, look: { ...now.look, hero: 'photo', corners: 'sharp' } }), ['full-width dark hero', 'square corners']);
  assert.deepEqual(changes(now, lookTheme('bold')),
    ['simple header', 'full-width dark hero', 'flat cards', 'square corners', 'capital headings', 'big headlines', 'Oswald + Source Sans fonts', 'new colours']);
  assert.deepEqual(changes(now, lookTheme('friendly')).slice(-2), ['new page colour', 'new colours']);
  // A missing look means the defaults.
  assert.deepEqual(changes({ ...now, look: undefined }, now), []);
  for (const o of remix(now, { seed: 9 })) assert.ok(o.changes.length > 0);
});

test('generated palettes are readable for any hue', () => {
  for (let h = 0; h < 360; h += 10) for (const a of [12, 150, 350]) {
    const p = paletteFromHue(h, a, { hero: 'photo' });
    assert.ok(p, `hue ${h}/${a}`);
    assert.deepEqual(colorErrors(p, { hero: 'photo' }), []);
  }
});

test('the photo hero needs a dark color that stays readable when see-through', () => {
  const colors = { ...LOOKS.classic.colors, dark: '#42424a' };
  assert.deepEqual(colorErrors(colors, { hero: 'split' }), []);
  assert.match(colorErrors(colors, { hero: 'photo' }).join('\n'), /darkened photo/);
  // Keeping those colors moves the look off the photo hero instead of failing.
  assert.notEqual(lookTheme('bold', { colors, fonts: 'barlow' }, { keepColors: true }).look.hero, 'photo');
});

test('unknown dials and values are refused', () => {
  const bad = withTheme({ ...content.theme, look: { hero: 'video', sparkle: 'yes' } });
  const errors = checkContent(bad).errors.join('\n');
  assert.match(errors, /theme\.look\.hero must be one of/);
  assert.match(errors, /theme\.look\.sparkle/);
});

test('applying a design writes the theme and fonts, refuses unreadable ones, and undoes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'remix-'));
  try {
    mkdirSync(join(dir, 'content')); mkdirSync(join(dir, 'lib'));
    cpSync(fileURLToPath(new URL('content/site.json', root)), join(dir, 'content/site.json'));
    cpSync(fileURLToPath(new URL('lib/fonts', root)), join(dir, 'lib/fonts'), { recursive: true });
    const original = JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8')).theme;

    applyTheme(lookTheme('bold'), dir);
    const after = JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8'));
    assert.equal(after.theme.look.hero, 'photo');
    assert.equal(after.business.name, content.business.name, 'the rest of the content is untouched');
    assert.match(readFileSync(join(dir, 'lib/fonts.ts'), 'utf8'), /fonts\/oswald-source'/);
    assert.ok(canUndo(dir));
    assert.ok(!existsSync(join(dir, 'content/site.json.tmp')) && !existsSync(join(dir, 'lib/fonts.ts.tmp')), 'no temporary files left');

    applyTheme(lookTheme('clean'), dir); // a second change keeps the first undo point
    assert.throws(() => applyTheme({ ...lookTheme('clean'), colors: { ...LOOKS.clean.colors, brand: '#cccccc' } }, dir), /does not pass/);
    assert.throws(() => applyTheme({ ...lookTheme('clean'), fonts: 'comic-sans' }, dir), /not available/);

    undo(dir);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'content/site.json'), 'utf8')).theme.colors, original.colors);
    assert.match(readFileSync(join(dir, 'lib/fonts.ts'), 'utf8'), new RegExp(`fonts/${original.fonts}'`));
    assert.ok(!canUndo(dir));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('white text never sits on a hover state that lightens its background (Codex review 5)', () => {
  const css = readFileSync(new URL('app/globals.css', root), 'utf8');
  const line = css.split('\n').find(l => l.includes('.btn-ghost-light {'));
  assert.ok(line, '.btn-ghost-light is defined');
  assert.doesNotMatch(line, /hover:bg-white/);
});
