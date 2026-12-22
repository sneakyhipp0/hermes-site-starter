import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BLOCKS } from '../lib/blocks.mjs';
import { checkContent, findAsks } from '../lib/content-check.mjs';

const root = new URL('../', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content/site.json', root), 'utf8'));

test('content/site.json has no problems', () => {
  assert.deepEqual(checkContent(content).errors, []);
});

test('the font file matches theme.fonts', () => {
  const fonts = readFileSync(new URL('lib/fonts.ts', root), 'utf8');
  assert.match(fonts, new RegExp(`from './fonts/${content.theme.fonts}'`));
  assert.ok(existsSync(new URL(`lib/fonts/${content.theme.fonts}.ts`, root)));
});

test('every block that is on has its pages, and no block that is off does', () => {
  for (const [id, block] of Object.entries(BLOCKS)) {
    for (const route of block.routes) {
      assert.equal(existsSync(new URL(route, root)), content.blocks.includes(id), `${route} (${id})`);
    }
  }
});

test('a live build has no open owner questions', { skip: process.env.SITE_LIVE !== '1' }, () => {
  assert.deepEqual(findAsks(content).map(a => a.question), []);
});

test('the checker catches common mistakes', () => {
  const bad = structuredClone(content);
  bad.blocks = [...bad.blocks, 'pricing-table'];
  bad.business.url = 'https://x.example.com/';
  // Works for any site: a second service is added when the site has only one.
  if (bad.services.length < 2) bad.services.push(structuredClone(bad.services[0]));
  bad.services[1].slug = bad.services[0].slug;
  bad.theme.colors.brand = 'blue';
  const errors = checkContent(bad).errors.join('\n');
  assert.match(errors, /Unknown block "pricing-table"/);
  assert.match(errors, /business\.url/);
  assert.match(errors, /used twice/);
  assert.match(errors, /theme\.colors\.brand/);
});

test('blank list items, unreadable colors and missing images are caught', () => {
  const bad = structuredClone(content);
  bad.contact.needs = [{}];
  bad.promises = [{}];
  bad.home.highlights = [''];
  bad.theme.colors.action = '#f08060';
  bad.blocks = [...new Set([...bad.blocks, 'gallery'])];
  bad.gallery = [{ src: '/images/nope.webp', alt: 'x' }];
  const errors = checkContent(bad, { publicDir: new URL('public/', root) }).errors.join('\n');
  assert.match(errors, /contact\.needs\[0\]\.label is required/);
  assert.match(errors, /promises\[0\]\.title is required/);
  assert.match(errors, /home\.highlights\[0\]/);
  assert.match(errors, /white text on call buttons/);
  assert.match(errors, /nope\.webp" is missing/);
});

test('wrong types, untidy form choices and outside images are caught', () => {
  const bad = structuredClone(content);
  bad.home.badge = {};
  bad.business.textable = 'yes';
  bad.contact.needs = [{ label: ' Help ' }, { label: 'x'.repeat(101) }];
  bad.home.image = 'https://cdn.example.com/a.jpg';
  const errors = checkContent(bad).errors.join('\n');
  assert.match(errors, /home\.badge must be text/);
  assert.match(errors, /business\.textable must be true or false/);
  assert.match(errors, /needs\[0\]\.label has extra spaces/);
  assert.match(errors, /needs\[1\]\.label is longer/);
  assert.match(errors, /must be a file under public/);
});

test('owner questions in switched-off blocks do not count', () => {
  const c = { ...structuredClone(content), blocks: [], gallery: [{ src: '/nope.svg', alt: 'x', caption: '[[ASK: caption]]' }] };
  const r = checkContent(c, { publicDir: new URL('public/', root) });
  assert.ok(!r.asks.some(a => a.question === 'caption'));
  assert.ok(!r.errors.some(e => e.includes('nope.svg')));
});

test('malformed collections give errors instead of crashing', () => {
  const bad = structuredClone(content);
  bad.services = 'oops'; bad.promises = [null]; bad.redirects = 'x';
  assert.doesNotThrow(() => checkContent(bad));
  assert.ok(checkContent(bad).errors.length >= 3);
});

test('content images exist', () => {
  assert.deepEqual(checkContent(content, { publicDir: new URL('public/', root) }).errors, []);
});

test('owner questions are found wherever they are', () => {
  const asks = findAsks({ a: 'x [[ASK: license number]] y', b: [{ c: '[[ASK:hours?]]' }] });
  assert.deepEqual(asks, [{ path: 'a', question: 'license number' }, { path: 'b[0].c', question: 'hours?' }]);
});

test('optional nested fields of the wrong type are caught (Codex review 3)', () => {
  const bad = structuredClone(content);
  bad.blocks = [...new Set([...bad.blocks, 'service-areas', 'brands'])];
  bad.services[0].image = {}; bad.services[0].imageAlt = 'x';
  bad.areas = [{ slug: 'a', name: 'A', intro: {} }];
  bad.brands = [{ name: 'B', note: {} }];
  const errors = checkContent(bad).errors.join('\n');
  assert.match(errors, /services\[0\]\.image must be text/);
  assert.match(errors, /areas\[0\]\.intro must be text/);
  assert.match(errors, /brands\[0\]\.note must be text/);
});

test('faded secondary text is checked for contrast too (Codex review 3)', () => {
  const bad = structuredClone(content);
  Object.assign(bad.theme.colors, { ink: '#767676', soft: '#ffffff', mist: '#ffffff' });
  assert.match(checkContent(bad).errors.join('\n'), /secondary text on white/);
});

test('form choices with hidden characters are refused (Codex review 3)', () => {
  const bad = structuredClone(content);
  bad.contact.needs = [{ label: 'Help\u0000now' }];
  assert.match(checkContent(bad).errors.join('\n'), /hidden characters/);
});

test('brand links on pale backgrounds are checked (Codex review 4)', () => {
  const bad = structuredClone(content);
  Object.assign(bad.theme.colors, { brand: '#4a7f95', soft: '#bcc9cc' });
  assert.match(checkContent(bad).errors.join('\n'), /links and hover states on soft backgrounds/);
});

test('blog posts are checked: slugs, dates and required words', () => {
  const c = structuredClone(content);
  c.posts = [
    { slug: 'Good Post', title: 'T', date: '2026-01-01', description: 'D', body: 'B' },
    { slug: 'dup', title: 'T', date: 'soon', description: 'D', body: 'B' },
    { slug: 'dup', title: '', date: '2026-01-01', description: 'D', body: 'B' },
  ];
  const errs = checkContent(c).errors.join('\n');
  assert.match(errs, /posts\[0\]\.slug must be lowercase/);
  assert.match(errs, /posts\[1\]\.date must be a date/);
  assert.match(errs, /posts\[2\]\.slug "dup" is used twice/);
  assert.match(errs, /posts\[2\]\.title is required/);
  c.blocks = c.blocks.filter(b => b !== 'blog');
  assert.ok(!checkContent(c).errors.some(e => e.startsWith('posts')), 'a switched-off blog is not checked');
});

test('social profiles must be https addresses on each network\'s own site', () => {
  const c = structuredClone(content);
  c.business.social = { facebook: 'https://www.facebook.com/ok', instagram: 'https://evil.example/x', tiktok: 'http://www.tiktok.com/@x', myspace: 'https://myspace.com/x' };
  const errs = checkContent(c).errors.join('\n');
  assert.ok(!/business\.social\.facebook/.test(errs));
  assert.match(errs, /business\.social\.instagram must be an https address on instagram\.com/);
  assert.match(errs, /business\.social\.tiktok must be an https address/);
  assert.match(errs, /business\.social\.myspace is not a known network/);
});
