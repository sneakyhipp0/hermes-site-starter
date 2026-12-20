// Where the wizard's photos go on a new site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { specFromIntake } from '../lib/intake.mjs';
import { photoFit, placePhotos } from '../lib/photos.mjs';

const base = { name: 'Direct Fit Windows', trade: 'other', tradeLabel: 'Windows and doors', phone: '2395550142', email: 'a@b.example', city: 'Lake Harbor', region: 'FL',
  blocks: ['gallery'], services: [{ name: 'Timber' }, { name: 'Aluminium' }, { name: 'uPVC' }, { name: 'Doors' }, { name: 'Conservatories' }] };
const ph = (n, alt, group = '') => ({ src: `/images/${n}.webp`, alt, group });

test('each service page gets the photo from its own section; none when nothing fits', () => {
  const { spec } = specFromIntake(base);
  const photos = [ph('hero', 'Front of a grey house'), ph('g84', 'Cream sash window', 'Timber photos'), ph('g39', 'Sash bay', 'Timber photos'),
    ph('g58', 'Anthracite sliding door', 'Aluminium photos'), ph('g17', 'White patio door', 'uPVC photos'), ph('g29', 'Navy stable door', 'Doors photos'),
    ph('x1', 'A van'), ph('x2', 'The team')];
  placePhotos(spec, photos);
  const img = Object.fromEntries(spec.services.map(s => [s.name, s.image]));
  assert.deepEqual(img, { Timber: '/images/g84.webp', Aluminium: '/images/g58.webp', uPVC: '/images/g17.webp', Doors: '/images/g29.webp', Conservatories: null });
  assert.equal(spec.home.image, '/images/hero.webp');
  assert.deepEqual(spec.about.images.map(i => i.src), ['/images/g39.webp', '/images/x1.webp', '/images/x2.webp'], 'About gets unused photos');
  assert.equal(spec.gallery.length, 8);
});

test('a description can match too, but a single shared word in a long name is not enough', () => {
  assert.ok(photoFit('Water Heaters', { alt: 'New water heater in a garage' }) > 0);
  assert.equal(photoFit('Water Heater Repair Service', { alt: 'Water under a sink' }), 0);
  assert.equal(photoFit('Doors', { alt: 'Cream sash window', group: 'Timber photos' }), 0);
});

test('photo groups are accepted by the wizard intake', () => {
  assert.doesNotThrow(() => specFromIntake({ ...base, photos: [{ file: 'a.jpg', alt: 'x', group: 'Timber photos' }] }));
  assert.throws(() => specFromIntake({ ...base, photos: [{ file: 'a.jpg', group: 5 }] }), /photo/);
});

test('shared words, owner questions and reuse never put a photo on the wrong service page', () => {
  const others = ['Aluminium Windows'];
  assert.equal(photoFit('Timber Windows', { group: 'Aluminium windows photos', alt: 'Aluminium window' }, others), 0);
  assert.ok(photoFit('Timber Windows', { group: 'Timber windows photos', alt: 'Sash window' }, others) > 0);
  assert.equal(photoFit('Timber', { alt: '[[ASK: is this timber or aluminium?]]' }), 0);
  const { spec } = specFromIntake({ ...base, services: [{ name: 'Roof Repair' }, { name: 'Roof Installation' }] });
  placePhotos(spec, [ph('a', 'Roof repair and roof installation'), ph('b', 'New roof installation')]);
  const imgs = spec.services.map(s => s.image);
  assert.equal(new Set(imgs.filter(Boolean)).size, imgs.filter(Boolean).length, 'no photo on two service pages');
  assert.equal(spec.services[1].image, '/images/b.webp');
});

test('one shared word is not enough for a long service name', () => {
  const others = ['Commercial Flat Roof Installation'];
  assert.equal(photoFit('Commercial Flat Roof Repair', { alt: 'Wooden fence repair' }, others), 0);
  assert.ok(photoFit('Commercial Flat Roof Repair', { alt: 'Repair of a commercial flat roof' }, others) > 0);
});
