// Old-site import: old page addresses -> new pages, and the imported about text and reviews.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { specFromIntake } from '../lib/intake.mjs';
import { oldPath, redirectsFor } from '../lib/redirects.mjs';
import { checkContent } from '../lib/content-check.mjs';

const base = { name: 'Hercules Concrete', trade: 'construction', phone: '2395550142', email: 'a@b.example', city: 'Lake Harbor', region: 'FL',
  areas: ['Lake Harbor', 'Naples'], blocks: ['service-areas', 'reviews'], services: [{ name: 'Concrete Driveways' }, { name: 'Patios' }] };

test('old addresses are tidied, and ones that cannot be redirected are left out', () => {
  assert.equal(oldPath('https://old.com/About-Us/?x=1#top'), '/About-Us');
  assert.equal(oldPath('/services/index.html'), '/services/index.html', 'the address people really use stays the source');
  for (const bad of ['/api/contact', '/API/Contact', '/api', '/_next/x', '/opengraph-image', '/', '/?p=3', '/wp-content/up.jpg', '/a:b', '/x(y)', 'mailto:a@b.example', '/feed/', '/' + 'a'.repeat(210)]) assert.equal(oldPath(bad), null, bad);
});

test('each old page goes to the matching new page, or home', () => {
  const { spec } = specFromIntake(base);
  const r = Object.fromEntries(redirectsFor(spec, ['/driveways/', '/about-us.html', '/lake-harbor-concrete', '/contact-us', '/testimonials',
    '/random-thing', '/services', '/services/concrete-driveways', '/patio-pavers', '/our-work', '/index.html', '/about/index.html', '/driveways/default.aspx'].map(path => ({ path }))));
  assert.deepEqual(r, { '/driveways': '/services/concrete-driveways', '/about-us.html': '/about', '/lake-harbor-concrete': '/service-areas/lake-harbor',
    '/contact-us': '/contact', '/testimonials': '/reviews', '/random-thing': '/', '/patio-pavers': '/services/patios', '/our-work': '/',
    '/index.html': '/', '/about/index.html': '/about', '/driveways/default.aspx': '/services/concrete-driveways' });
  assert.equal(Object.keys(r).includes('/services'), false, 'pages the new site already has need no redirect');
});

test('imported about text, reviews and old pages make a valid site; missing review details stay questions', () => {
  const { spec } = specFromIntake({ ...base, about: 'We pour driveways in Lake Harbor. Ask us [[anything]].\n\nRun by Sam.',
    reviews: [{ name: 'Ann', text: 'Great job', source: 'Google' }], oldPages: [{ path: '/about-us' }],
    redirects: [['/about-us', '/contact']] });
  assert.deepEqual(spec.about.paragraphs, ['We pour driveways in Lake Harbor. Ask us anything.', 'Run by Sam.']);
  assert.equal(spec.home.aboutText, 'We pour driveways in Lake Harbor. Ask us anything.');
  assert.match(spec.reviews[0].date, /\[\[ASK:/);
  assert.equal(spec.reviews[0].source, 'Google');
  assert.deepEqual(spec.redirects, [['/about-us', '/contact']], 'a redirect the owner gave wins');
  assert.deepEqual(checkContent(spec).errors.filter(e => !e.startsWith('Image ')), []);
});

test('bad import answers are refused with plain reasons', () => {
  assert.throws(() => specFromIntake({ ...base, reviews: [{ name: '', text: 'x' }] }), /reviewer name/);
  assert.throws(() => specFromIntake({ ...base, oldPages: [{ path: 3 }] }), /old website pages/);
  assert.throws(() => specFromIntake({ ...base, about: 5 }), /about text/);
});
