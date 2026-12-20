// Starter-only test (the assemble script leaves it out of new sites).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble } from '../scripts/assemble.mjs';
import { BLOCKS } from '../lib/blocks.mjs';

const spec = name => JSON.parse(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), 'utf8'));

test('base-only: every optional block page is removed, the base stays', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  try {
    const out = join(dir, 'site');
    const r = assemble(spec('demo-base'), out);
    for (const b of Object.values(BLOCKS)) for (const route of b.routes) assert.ok(!existsSync(join(out, route)), route);
    for (const p of ['app/page.tsx', 'app/services/[slug]/page.tsx', 'app/contact/page.tsx', 'app/api/contact/route.ts'])
      assert.ok(existsSync(join(out, p)), p);
    assert.match(readFileSync(join(out, 'lib/fonts.ts'), 'utf8'), /fonts\/barlow'/);
    assert.ok(existsSync(join(out, 'lib/fonts/jakarta-inter.ts')), 'other font pairs stay for remixing');
    for (const p of ['scripts/remix.mjs', 'lib/looks.mjs']) assert.ok(existsSync(join(out, p)), p);
    const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'greenfield-lawn-care');
    assert.equal(pkg.scripts.assemble, undefined);
    for (const p of ['scripts/assemble.mjs', 'tests/assemble.test.mjs', 'examples', 'public/images/demo-gallery-1.svg'])
      assert.ok(!existsSync(join(out, p)), p);
    assert.equal(JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8')).business.name, 'Greenfield Lawn Care');
    assert.equal(r.asks.length, 2); // the base demo leaves its third promise to the owner
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('all blocks: demo images the spec uses are kept', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  try {
    const out = join(dir, 'site');
    assemble(spec('demo-all'), out);
    assert.ok(existsSync(join(out, 'public/images/demo-gallery-1.svg')));
    for (const b of Object.values(BLOCKS)) for (const route of b.routes) assert.ok(existsSync(join(out, route)), route);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('data of switched-off blocks never reaches the new site', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  try {
    const s = { ...spec('demo-base'), gallery: [{ src: '/images/demo-gallery-1.svg', alt: 'x', caption: '[[ASK: caption]]' }] };
    const out = join(dir, 'site');
    const r = assemble(s, out);
    assert.equal(JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8')).gallery, undefined);
    assert.ok(!existsSync(join(out, 'public/images/demo-gallery-1.svg')));
    assert.ok(!r.asks.some(a => a.question === 'caption'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('refuses to assemble inside the starter, whatever the letter case', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  assert.throws(() => assemble(spec('demo-base'), join(root, 'tmp-site')), /outside the starter/);
  if (process.platform === 'win32') assert.throws(() => assemble(spec('demo-base'), join(root.toUpperCase(), 'tmp-site')), /outside the starter/);
});

test('a new site can start with any Google fonts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  try {
    const s = spec('demo-base');
    s.theme = { ...s.theme, fonts: 'custom', customFonts: { display: 'Bebas Neue', body: 'Open Sans' } };
    assemble(s, join(dir, 'site'));
    assert.match(readFileSync(join(dir, 'site/lib/fonts.ts'), 'utf8'), /fonts\/custom'/);
    assert.match(readFileSync(join(dir, 'site/lib/fonts/custom.ts'), 'utf8'), /Bebas_Neue\(/);
    assert.throws(() => assemble({ ...s, theme: { ...s.theme, customFonts: { display: 'Nope Font', body: 'Inter' } } }, join(dir, 'bad')), /not a Google font/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a remix undo point in the starter never reaches a new site (Codex review 5)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  const undo = fileURLToPath(new URL('../.remix-undo.json', import.meta.url));
  const had = existsSync(undo);
  try {
    if (!had) writeFileSync(undo, '{}');
    assemble(spec('demo-base'), join(dir, 'site'));
    assert.ok(!existsSync(join(dir, 'site/.remix-undo.json')));
  } finally {
    if (!had) rmSync(undo, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});

test('refuses a bad spec and a non-empty folder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-'));
  try {
    assert.throws(() => assemble({ ...spec('demo-base'), blocks: ['nope'] }, join(dir, 'a')), /Unknown block/);
    assemble(spec('demo-base'), join(dir, 'b'));
    assert.throws(() => assemble(spec('demo-base'), join(dir, 'b')), /not empty/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
