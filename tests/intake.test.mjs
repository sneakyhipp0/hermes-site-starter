// The New-site wizard: answers -> a valid site spec -> an assembled site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BLOCKS } from '../lib/blocks.mjs';
import { checkContent, colorErrors } from '../lib/content-check.mjs';
import { intakeErrors, slugify, specFromIntake, usPhone } from '../lib/intake.mjs';
import { TRADES, TRADE_IDS } from '../lib/trades.mjs';
import { newSite, paletteFromLogo } from '../scripts/new-site.mjs';

const base = { name: 'Gulf Coast Plumbing & Drain', trade: 'plumber', phone: '(239) 555-0142', email: 'office@gulfcoast.test', city: 'Lake Harbor', region: 'fl' };
const allBlocks = Object.keys(BLOCKS);

test('every trade, with every block or none, makes a spec that passes the content checks', () => {
  for (const trade of TRADE_IDS) for (const blocks of [allBlocks, [], undefined]) {
    const { spec, questions } = specFromIntake({ ...base, trade, blocks, areas: ['Lake Harbor', 'River City', 'Lake Harbor'], ...(trade === 'other' ? { tradeLabel: 'Pool care' } : {}) });
    assert.deepEqual(checkContent(spec).errors, [], `${trade} ${blocks ? blocks.length : 'preset'} blocks`);
    assert.ok(questions > 0, 'unknowns are owner questions');
    assert.equal(spec.business.schemaType, TRADES[trade].schemaType);
  }
});

test('nothing is stated that the owner did not give', () => {
  const { spec } = specFromIntake(base);
  const text = JSON.stringify(spec);
  assert.doesNotMatch(text, /since \d{4}|Licensed|Free estimates|years|guarantee|reviews? from/i);
  assert.match(spec.business.license.number, /^\[\[ASK:/, 'license number asked, not invented');
  assert.match(spec.home.aboutText, /^\[\[ASK:/);
  assert.ok(spec.promises.every(p => p.title.startsWith('[[ASK:')));
  // Given facts do appear.
  const given = specFromIntake({ ...base, since: 2011, license: { number: 'CFC1234567' }, freeEstimates: true, textable: true, hours: '24/7' }).spec;
  assert.ok(given.home.highlights.includes('In business since 2011'));
  assert.ok(given.home.highlights.includes('Free estimates'));
  assert.equal(given.business.license.number, 'CFC1234567');
  assert.match(given.contact.intro, /^Call or text \(239\) 555-0142/);
  assert.equal(given.business.hours, '24/7');
});

test('answers are checked with plain messages', () => {
  assert.deepEqual(intakeErrors(base), []);
  const errs = intakeErrors({ name: '', trade: 'astronaut', phone: '555', email: 'nope', city: '', region: 'Florida', since: 1700, domain: 'not a domain' });
  assert.equal(errs.length, 8, errs.join(' | '));
  assert.throws(() => specFromIntake({ ...base, phone: '12' }), /10 digits/);
  assert.deepEqual(usPhone('1-239-555-0142'), { phone: '(239) 555-0142', phoneE164: '+12395550142' });
  assert.equal(slugify('Gulf Coast Plumbing & Drain, LLC'), 'gulf-coast-plumbing-and-drain-llc');
});

test('the owner\'s own services and towns are used, with preset details where the name matches', () => {
  const { spec } = specFromIntake({ ...base, services: [{ name: 'Drain Cleaning', includes: ['Kitchen and bath drains'] }, { name: 'Backflow Testing', short: 'Yearly backflow tests.' }, 'Drain Cleaning'], areas: ['Lake Harbor', 'River City'] });
  assert.deepEqual(spec.services.map(s => s.slug), ['drain-cleaning', 'backflow-testing', 'drain-cleaning-2']);
  assert.deepEqual(spec.services[0].includes, ['Kitchen and bath drains'], 'only what the owner confirmed');
  assert.match(spec.services[2].includes[0], /^\[\[ASK:/, 'a preset name alone states nothing it includes');
  assert.equal(spec.services[1].short, 'Yearly backflow tests.');
  assert.match(spec.services[1].includes[0], /^\[\[ASK:/);
  assert.deepEqual(spec.areas.map(a => a.slug), ['lake-harbor', 'river-city']);
  assert.equal(spec.business.url, 'https://gulf-coast-plumbing-and-drain.example.com', 'no domain yet: a placeholder address');
  assert.equal(specFromIntake({ ...base, domain: 'https://GulfCoastPlumbing.com/' }).spec.business.url, 'https://gulfcoastplumbing.com');
});

test('a palette from the logo\'s colours is readable, and grey logos fall back to the look', () => {
  const look = { hero: 'split' };
  const p = paletteFromLogo(['#0a5c9e', '#f28c28', '#ffffff'], look);
  assert.ok(p);
  assert.deepEqual(colorErrors(p, look), []);
  assert.equal(paletteFromLogo(['#000000', '#ffffff', '#777777'], look), null);
});

test('newSite assembles a checked site with the uploaded logo and photos, and no wizard files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'newsite-'));
  try {
    const files = join(dir, 'uploads');
    mkdirSync(files);
    writeFileSync(join(files, 'Logo Final.PNG'), 'png');
    writeFileSync(join(files, 'truck.jpg'), 'jpg');
    writeFileSync(join(files, 'evil.exe'), 'no');
    const out = join(dir, 'site');
    const r = newSite({ ...base, blocks: ['gallery', 'reviews'], logo: 'Logo Final.PNG', logoColors: ['#0a5c9e', '#f28c28'],
      photos: [{ file: 'truck.jpg', alt: 'Our service truck' }, { file: 'evil.exe' }, { file: '../../escape.jpg' }] }, out, { files });
    const site = JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8'));
    assert.equal(site.business.logo, '/images/logo-final.png');
    assert.ok(existsSync(join(out, 'public/images/logo-final.png')));
    assert.deepEqual(site.gallery, [{ src: '/images/truck.jpg', alt: 'Our service truck', caption: '' }]);
    assert.equal(site.home.image, '/images/truck.jpg');
    assert.ok(!existsSync(join(out, 'public/images/evil.exe')), 'only pictures are copied');
    assert.ok(r.paletteFromLogo);
    assert.deepEqual(checkContent(site).errors, []);
    for (const f of ['scripts/new-site.mjs', 'lib/intake.mjs', 'lib/trades.mjs', 'tests/intake.test.mjs', 'scripts/assemble.mjs'])
      assert.ok(!existsSync(join(out, f)), `${f} stays in the starter`);
    assert.ok(r.questions > 0);
    assert.ok(existsSync(join(out, 'app/icon.png')), 'the logo is the tab icon');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});


test('"Other" businesses are named by what they do, not "Other local service"', () => {
  const pool = { ...base, trade: 'other', services: ['Weekly Pool Cleaning'] };
  assert.equal(specFromIntake({ ...pool, tradeLabel: 'Pool Care' }).spec.home.headline, 'Pool Care in Lake Harbor');
  assert.throws(() => specFromIntake(pool), /what the business does/, 'never borrowed from a service name');
  assert.match(specFromIntake({ ...pool, tradeLabel: 'Pool Care' }).spec.about.intro, /is a pool care business based in/);
  assert.doesNotMatch(JSON.stringify(specFromIntake({ ...pool, tradeLabel: 'Pool Care' }).spec), /Other local service|Weekly Pool Cleaning in Cape/);
});

test('without a logo the tab icon is the first letter on the brand colour', async () => {
  const { monogram } = await import('../scripts/new-site.mjs');
  const svg = monogram('9th Street Plumbing', '#0a5c9e');
  assert.match(svg, />9<\/text>/);
  assert.match(svg, /fill="#0a5c9e"/);
  assert.match(monogram('<script>', 'red'), /fill="#1d6a86".*>S<\/text>/s, 'only a letter or digit, only a hex colour');
});

test('unticking every service leaves one owner question, not the preset list', () => {
  const { spec } = specFromIntake({ ...base, services: [] });
  assert.equal(spec.services.length, 1);
  assert.match(spec.services[0].name, /^\[\[ASK:/);
  // No list given at all (e.g. from the command line): preset names, but nothing claimed about them.
  const preset = specFromIntake(base).spec.services;
  assert.equal(preset.length, TRADES.plumber.services.length);
  assert.ok(preset.every(x => x.includes.every(i => i.startsWith('[[ASK:'))));
});

test('uploads with similar names never overwrite each other', () => {
  const dir = mkdtempSync(join(tmpdir(), 'newsite-names-'));
  try {
    const files = join(dir, 'uploads'); mkdirSync(files);
    writeFileSync(join(files, 'Logo Final.png'), 'a'); writeFileSync(join(files, 'logo-final.png'), 'b');
    const out = join(dir, 'site');
    newSite({ ...base, blocks: ['gallery'], logo: 'Logo Final.png', photos: [{ file: 'logo-final.png', alt: 'Van' }] }, out, { files });
    const site = JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8'));
    assert.notEqual(site.business.logo, site.gallery[0].src);
    assert.equal(readFileSync(join(out, 'public', site.business.logo), 'utf8'), 'a');
    assert.equal(readFileSync(join(out, 'public', site.gallery[0].src), 'utf8'), 'b');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a single serving town is used as the service area, and every urgent request choice is marked urgent', () => {
  assert.equal(specFromIntake({ ...base, areas: ['River City'] }).spec.business.serviceAreaLabel, 'River City');
  const needs = specFromIntake({ ...base, trade: 'hvac' }).spec.contact.needs;
  assert.deepEqual(needs.filter(n => n.urgent).map(n => n.label), ['No cooling (urgent)', 'No heat (urgent)']);
});

test('the service area names the towns the owner listed', () => {
  const label = areas => specFromIntake({ ...base, areas }).spec.business.serviceAreaLabel;
  assert.equal(label(['River City', 'Naples']), 'River City and Naples');
  assert.equal(label(['Lake Harbor', 'River City', 'Naples']), 'Lake Harbor, River City and Naples');
  assert.equal(label(['A', 'B', 'C', 'D', 'E']), 'A, B and 3 more towns');
  assert.equal(label([]), 'Lake Harbor', 'no towns given: the home town');
});

test('long names make clean slugs (no trailing dash after shortening)', () => {
  const long = 'Residential and Commercial Air Conditioning Installation in Homes';
  assert.doesNotMatch(slugify(long), /^-|-$/);
  assert.ok(slugify(long).length <= 60);
  const { spec } = specFromIntake({ ...base, name: long, services: [long], areas: [long] });
  assert.deepEqual(checkContent(spec).errors, []);
});

test('odd or malformed answers are refused with plain messages, never a broken site', () => {
  const bad = [
    { trade: 'constructor' }, { look: 'constructor' }, { blocks: ['constructor'] }, { areas: 'Town' }, { services: [null] },
    { redirects: [['bad', '/good']] }, { photos: 'photo' }, { photos: [null] }, { photos: [{ file: 42 }] }, { logo: 42 },
    { logoColors: 'red' }, { since: 'abc' }, { since: '2011x' }, { since: 'Infinity' }, { name: '!!!' }, { license: { number: 5 } },
  ];
  for (const extra of bad) assert.ok(intakeErrors({ ...base, ...extra }).length > 0, JSON.stringify(extra));
});

test('owner text with brackets cannot break an owner question, and broken markers are caught', () => {
  const { spec } = specFromIntake({ ...base, services: ['AC ] Repair [x]'], areas: ['Town ]]'] });
  const r = checkContent(spec);
  assert.deepEqual(r.errors, []);
  assert.equal(r.asks.length, (JSON.stringify(spec).match(/\[\[ASK:/g) ?? []).length, 'every question is visible to the launch check');
  const broken = structuredClone(spec); broken.home.aboutText = '[[ASK: who ] are you]]';
  assert.ok(checkContent(broken).errors.some(e => /marker is broken/.test(e)));
});

test('a whitespace-only license number is treated as not given', () => {
  const { spec } = specFromIntake({ ...base, license: { number: '   ' } });
  assert.match(spec.business.license.number, /^\[\[ASK:/);
  assert.deepEqual(checkContent(spec).errors, []);
});

test('SVG uploads are not copied into the site', () => {
  const dir = mkdtempSync(join(tmpdir(), 'newsite-svg-'));
  try {
    const files = join(dir, 'uploads'); mkdirSync(files);
    writeFileSync(join(files, 'logo.svg'), '<svg><script>alert(1)</script></svg>');
    const out = join(dir, 'site');
    newSite({ ...base, logo: 'logo.svg' }, out, { files });
    assert.ok(!existsSync(join(out, 'public/images/logo.svg')));
    assert.equal(JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8')).business.logo, null);
    assert.ok(existsSync(join(out, 'app/icon.svg')), 'the generated letter icon instead');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('pictures named like Windows devices are renamed safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'newsite-dev-'));
  try {
    const files = join(dir, 'uploads'); mkdirSync(files);
    writeFileSync(join(files, 'con!.png'), 'x');
    const out = join(dir, 'site');
    newSite({ ...base, blocks: ['gallery'], photos: [{ file: 'con!.png', alt: 'Truck' }] }, out, { files });
    assert.equal(JSON.parse(readFileSync(join(out, 'content/site.json'), 'utf8')).gallery[0].src, '/images/image-con.png');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('"Other": what the business does must be ordinary visible words', () => {
  const pool = { ...base, trade: 'other', services: ['Weekly Pool Cleaning'] };
  for (const bad of ['​', '[[ASK: Windows and doors]]', 'Windows‮ and doors', ' - ', 'Windowsand doors']) assert.throws(() => specFromIntake({ ...pool, tradeLabel: bad }), /what the business does/i, JSON.stringify(bad));
  assert.doesNotThrow(() => specFromIntake({ ...pool, tradeLabel: 'Windows & doors' }));
});

test('social profiles from the brand check reach the business, only on each network\'s own site', () => {
  const spec = specFromIntake({ ...base, social: { instagram: 'https://www.instagram.com/gulfcoastplumbing/', tiktok: 'https://evil.example/@x',
    facebook: 'http://www.facebook.com/gulf', youtube: 'javascript:alert(1)', myspace: 'https://myspace.com/x' } }).spec;
  assert.deepEqual(spec.business.social, { instagram: 'https://www.instagram.com/gulfcoastplumbing/' });
  assert.equal(specFromIntake(base).spec.business.social, undefined);
});
