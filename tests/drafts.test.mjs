// Owner questions and drafted wording (scripts/drafts.mjs, used by Site Studio).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkContent, demoImages, findAsks, getAt, parsePath, pendingDrafts } from '../lib/content-check.mjs';
import { specFromIntake } from '../lib/intake.mjs';
import { answerOne, answeredOf, applyDrafts, askKind, checkSuggestion, draftProblems, factsOf, foundAt, imageFor, listOf, planOf, suggestOf } from '../scripts/drafts.mjs';

const site = (extra = {}) => specFromIntake({ name: 'Hercules Concrete', trade: 'construction', phone: '(239) 555-0142',
  email: 'office@hercules.test', city: 'Lake Harbor', region: 'FL', areas: ['Lake Harbor', 'Naples'],
  blocks: ['service-areas', 'reviews', 'gallery'], photos: [{ file: 'slab.jpg', alt: '' }], ...extra }).spec;

test('owner facts are never drafted; wording and photo descriptions are', () => {
  assert.equal(askKind('business.license.number'), 'owner');
  assert.equal(askKind('reviews[0].text'), 'owner');
  assert.equal(askKind('plans[0].includes[0]'), 'owner');
  assert.equal(askKind('services[1].includes[2]'), 'owner');
  assert.equal(askKind('promises[0].title'), 'draft');
  assert.equal(askKind('areas[3].intro'), 'draft');
  assert.equal(askKind('gallery[0].alt'), 'photo');
  assert.equal(askKind('home.imageAlt'), 'photo');
  const c = site();
  const plan = planOf(c);
  assert.ok(plan.items.length > 0);
  assert.ok(plan.items.every(i => i.kind !== 'owner'));
  for (const i of plan.items.filter(x => x.kind === 'photo')) assert.equal(i.image, imageFor(c, i.path));
  assert.doesNotMatch(JSON.stringify(plan.facts), /\[\[ASK:/, 'facts carry no open questions');
});

test('a draft may not state what the facts do not', () => {
  const facts = factsOf(site());
  const ok = 'Concrete driveways, patios and slabs for homes and businesses in Naples.';
  assert.deepEqual(draftProblems(ok, 'areas[1].intro', facts), []);
  for (const bad of ['Serving Naples for 20 years.', 'Fully licensed and insured.', 'Same-day quotes, guaranteed.',
    'The best concrete crew in Florida.', 'Free estimates on every job.', 'Rated 5 stars by our customers.',
    'Family-owned since day one.', 'See https://example.com', 'Call [[ASK: x]]', 'Get an estimate at no cost.', 'A complimentary quote.'])
    assert.notDeepEqual(draftProblems(bad, 'areas[1].intro', facts), [], bad);
  assert.notDeepEqual(draftProblems('x'.repeat(80), 'promises[0].title', facts), [], 'titles stay short');
});

test('applying drafts fills only checked ones and marks them for the owner', () => {
  const c = site();
  const [a, b] = planOf(c).items.filter(i => i.kind === 'draft');
  const r = applyDrafts(c, [
    { path: a.path, question: a.question, text: 'Concrete work done carefully, start to finish.' },
    { path: b.path, question: b.question, text: 'Over 30 years of experience.' },
    { path: 'business.hours', question: 'opening hours', text: 'Mon-Fri 8-5' },
  ]);
  assert.equal(r.applied.length, 1);
  assert.equal(r.refused.length, 2);
  assert.equal(getAt(r.content, a.path), 'Concrete work done carefully, start to finish.');
  assert.match(getAt(r.content, b.path), /\[\[ASK:/, 'refused draft stays a question');
  assert.deepEqual(checkContent(r.content).errors, []);
  assert.equal(checkContent(r.content).drafts.length, 1, 'counts as a draft to check');
  assert.equal(findAsks(r.content).length, findAsks(c).length - 1);
  assert.equal(c.drafts, undefined, 'the original is not changed');
});

test('the owner answers, approves or rewrites', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.kind === 'draft');
  const { content: c } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'Concrete work done carefully.' }]);
  const [d] = pendingDrafts(c);
  const seen = { id: d.id, seen: d.text, seenCurrent: d.current };
  assert.equal(pendingDrafts(answerOne(c, { ...seen, approve: true })).length, 0, 'approve');
  assert.throws(() => answerOne(c, { ...seen, seenCurrent: 'other', approve: true }), /changed since/, 'approval covers only what was seen');
  const re = answerOne(c, { ...seen, text: 'Our own words.' });
  assert.equal(getAt(re, item.path), 'Our own words.');
  assert.equal(pendingDrafts(re).length, 0, 'rewrite counts as checked');
  const hours = answerOne(c, { path: 'business.hours', question: 'opening hours', text: 'Mon–Fri 7am–4pm' });
  assert.equal(hours.business.hours, 'Mon–Fri 7am–4pm');
  assert.throws(() => answerOne(c, { path: 'business.hours', question: 'opening hours', text: 'see [[ASK: x]]' }));
  assert.throws(() => answerOne(c, { path: 'business.hours', question: 'opening hours', text: '  ' }));
  assert.throws(() => answerOne(hours, { path: 'business.hours', question: 'opening hours', text: 'again' }), /no longer open/);
  const l = listOf(c);
  assert.equal(l.drafts.length, 1);
  assert.deepEqual(l.drafts[0].foundAt, [item.path]);
  assert.equal(l.open, findAsks(c).length);
  assert.deepEqual(l.groups.flatMap(g => g.items.map(i => i.n)), [...Array(l.open)].map((_, i) => i + 1), 'numbered 1…N');
});

test('moving, editing, deleting or switching off a draft never clears it', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.path.startsWith('areas'));
  const { content: c } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'Concrete work in Naples.' }]);
  const moved = structuredClone(c);
  moved.about.intro = getAt(moved, item.path);
  moved.areas.splice(parsePath(item.path)[1], 1);
  assert.equal(checkContent(moved).drafts.length, 1, 'still blocks going live');
  assert.deepEqual(listOf(moved).drafts[0].foundAt, ['about.intro'], 'shows where the wording is now');
  const off = structuredClone(c); off.blocks = off.blocks.filter(b => b !== 'service-areas');
  assert.equal(checkContent(off).drafts.length, 1, 'switching the block off does not clear it');
  const reused = structuredClone(c);
  const keys = parsePath(item.path); let v = reused; for (const k of keys.slice(0, -1)) v = v[k];
  v[keys.at(-1)] = 'Different text.';
  const [d] = pendingDrafts(reused);
  assert.equal(d.changed, true);
  assert.throws(() => answerOne(reused, { id: d.id, seen: d.text, seenCurrent: d.current, text: 'Mine.' }), /moved or changed/, 'no rewrite of a moved draft');
  v[keys.at(-1)] = '[[ASK: ' + item.question + ']]';
  assert.ok(!planOf(reused).items.some(i => i.path === item.path), 'no new draft over an unchecked one');
});

test('only whole single-question fields are drafted, and answers must match an open question', () => {
  const c = site();
  c.home.aboutText = '[[ASK: first part]] and [[ASK: second part]]';
  assert.ok(!planOf(c).items.some(i => i.path === 'home.aboutText'), 'two questions in one field are left to the owner');
  assert.throws(() => answerOne(c, { path: 'home.intro', question: 'first part', text: 'x' }), /no longer open/);
  const a = answerOne(c, { path: 'home.aboutText', question: 'second part', text: 'B' });
  assert.equal(a.home.aboutText, '[[ASK: first part]] and B');
});

test('key names and contact details are not facts; prices are refused', () => {
  const facts = factsOf(site());
  assert.equal(facts.business.license?.number ?? null, facts.business.license?.number ?? null);
  assert.notDeepEqual(draftProblems('We are licensed and bonded.', 'home.aboutText', facts), [], 'a "license" key is not a licence');
  assert.notDeepEqual(draftProblems('Driveways from 555 a slab.', 'home.aboutText', facts), [], 'phone digits are not a price');
  assert.notDeepEqual(draftProblems('Pads poured at a fair rate per square foot.', 'home.aboutText', facts), []);
  assert.notDeepEqual(draftProblems('Since we started, quality first.', 'home.aboutText', facts), []);
});

test('demo pictures are listed until replaced, and are never described as job photos', () => {
  const c = site({ photos: [] });
  assert.ok(demoImages(c).length > 0);
  assert.ok(checkContent(c).demoImages.length > 0);
  assert.ok(!planOf(c).items.some(i => i.path.startsWith('gallery')), 'no drafting about demo pictures');
});

test('drafts never restate free, licence, insurance or time in business', () => {
  const f = factsOf(site({ since: '2011', freeEstimates: true, license: { label: 'Licensed', number: 'CGC123' } }));
  for (const bad of ['Free estimates on every job.', 'Free estimates and repairs.', 'Licensed in every state.', 'We are bonded.',
    'Fully insured.', 'In business for 3 years.', 'Serving Lake Harbor since 2011.', 'Established in Lake Harbor.'])
    assert.notDeepEqual(draftProblems(bad, 'home.aboutText', f), [], bad);
  assert.deepEqual(draftProblems('Driveways, patios and slabs across Lake Harbor and Naples.', 'home.aboutText', f), []);
});

test('keys that would make two fields share a path are refused', () => {
  const c = site();
  c.about['intro.x'] = 'x';
  assert.ok(checkContent(c).errors.some(e => /Content keys cannot/.test(e)));
});

test('a rewrite never leaves a copy of the draft unchecked; paraphrases and blank questions', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.kind === 'draft');
  const { content: c } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'Concrete work done carefully.' }]);
  const copied = structuredClone(c); copied.about.intro = 'Concrete work done carefully.';
  const [d] = pendingDrafts(copied);
  assert.throws(() => answerOne(copied, { id: d.id, seen: d.text, seenCurrent: d.current, text: 'Mine.' }), /appears elsewhere/);
  for (const bad of ['Our quotes cost nothing.', 'We carry liability coverage.', 'Estimates at no charge.'])
    assert.notDeepEqual(draftProblems(bad, 'home.aboutText', factsOf(c0)), [], bad);
  const blank = structuredClone(c0); blank.home.aboutText = '[[ASK: ]]';
  assert.equal(answerOne(blank, { path: 'home.aboutText', question: '', text: 'Filled.' }).home.aboutText, 'Filled.');
});

test('Studio ledger keeps a draft pending if the site record is dropped but the wording stays', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.kind === 'draft');
  const { content: c } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'Concrete work done carefully.' }]);
  const ledger = structuredClone(c.drafts);
  const dropped = structuredClone(c); delete dropped.drafts;
  const l = listOf(dropped, ledger);
  assert.equal(l.drafts.length, 1);
  assert.equal(l.drafts[0].orphan, true);
  const edited = structuredClone(c0); // wording no longer found (edited or removed): still pending
  const l2 = listOf(edited, ledger);
  assert.equal(l2.drafts.length, 1);
  assert.deepEqual(l2.drafts[0].foundAt, []);
});

test('near copies are found; guarantees and indirect free offers are refused', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.kind === 'draft');
  const { content: c, applied } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'We install swimming pools.' }]);
  assert.match(applied[0].id, /^[0-9a-f]{8}$/, 'apply reports the id it made');
  const copied = structuredClone(c); copied.about.intro = 'we install SWIMMING pools!';
  const [d] = pendingDrafts(copied);
  assert.ok(foundAt(copied, d.text).includes('about.intro'));
  assert.throws(() => answerOne(copied, { id: d.id, seen: d.text, seenCurrent: d.current, text: 'Mine.' }), /appears elsewhere/);
  for (const bad of ['We guarantee every repair.', 'Estimates are included at no additional cost.', 'Money-back if you are not happy.'])
    assert.notDeepEqual(draftProblems(bad, 'home.aboutText', factsOf(c0)), [], bad);
});

test('ledger originals win over edited site records; rejected wording blocks while it remains', () => {
  const c0 = site();
  const item = planOf(c0).items.find(i => i.kind === 'draft');
  const { content: c } = applyDrafts(c0, [{ path: item.path, question: item.question, text: 'On-site repairs for driveways.' }]);
  const ledger = structuredClone(c.drafts);
  const [id] = Object.keys(ledger);
  const altered = structuredClone(c);
  altered.about.intro = 'On-site repairs for driveways.';
  altered.drafts[id] = { ...altered.drafts[id], text: 'Contact us' };
  const l = listOf(altered, ledger);
  assert.ok(l.drafts.some(d => d.id === id && d.text === 'On-site repairs for driveways.' && d.altered), 'original still listed');
  const copy = structuredClone(c); copy.about.intro = 'Onsite repairs for driveways';
  assert.ok(foundAt(copy, 'On-site repairs for driveways.').includes('about.intro'), 'joined spelling is a copy');
  const rejected = { [id]: { ...ledger[id], rejected: true } };
  const cleared = structuredClone(c0);
  assert.equal(listOf(cleared, rejected).drafts.length, 0, 'rejected wording gone: nothing pending');
  assert.equal(listOf(copy, rejected).drafts.filter(d => d.rejected).length, 1, 'rejected wording still on the site: pending');
  assert.notDeepEqual(draftProblems('We arrive the same day.', 'home.aboutText', { business: {}, x: 'We do not offer same-day service.' }), []);
});

test('shortened copies are found; response times and unselected emergency service are refused', () => {
  const c = site();
  c.about.intro = 'We install swimming pools.';
  assert.ok(foundAt(c, 'We install swimming pools. Ask us about your backyard.').includes('about.intro'));
  const f = factsOf(c);
  for (const bad of ['We respond in under an hour.', 'We provide emergency service.', 'Quick turnaround on every job.'])
    assert.notDeepEqual(draftProblems(bad, 'home.aboutText', f), [], bad);
  const withEmergency = factsOf(site({ blocks: ['service-areas', 'emergency'] }));
  assert.deepEqual(draftProblems('Call us for emergency repairs.', 'home.aboutText', withEmergency), []);
});

test('one question at a time: a suggestion is checked, and the owner’s own words count as facts', () => {
  const c = site();
  const it = planOf(c).items.find(i => i.kind === 'draft');
  assert.equal(suggestOf(c, it).item.path, it.path);
  assert.throws(() => suggestOf(c, { path: 'business.license.number', question: 'x' }), /no longer open/);
  assert.notDeepEqual(checkSuggestion(c, { ...it, text: 'Serving Naples for 20 years.' }).problems, []);
  assert.deepEqual(checkSuggestion(c, { ...it, text: 'Serving Naples for 20 years.', ownerText: 'we have done this 20 years' }).problems, []);
  assert.notDeepEqual(checkSuggestion(c, { ...it, text: 'Free estimates, 20 years.', ownerText: 'we have done this 20 years' }).problems, [],
    'only what the owner wrote is allowed');
});

test('answers can be changed later, only while the field still says what the owner was shown', () => {
  const c = site();
  const it = planOf(c).items.find(i => i.kind === 'draft');
  const a = answerOne(c, { path: it.path, question: it.question, text: 'Clear written quotes.' });
  const answers = { [it.path]: { question: it.question, value: 'Clear written quotes.' } };
  assert.deepEqual(answeredOf(a, answers).map(x => [x.path, x.current, x.changed]), [[it.path, 'Clear written quotes.', false]]);
  assert.throws(() => answerOne(a, { change: true, path: it.path, text: 'New', seen: 'Old' }), /changed since/);
  const b = answerOne(a, { change: true, path: it.path, text: ' Tidy job sites. ', seen: 'Clear written quotes.' });
  assert.equal(getAt(b, it.path), 'Tidy job sites.');
  assert.equal(answeredOf(b, answers)[0].changed, true);
  assert.deepEqual(answeredOf(c, answers), [], 'a field that is a question again is not listed');
  assert.throws(() => answerOne(a, { change: true, path: it.path, text: '[[ASK: x]]', seen: 'Clear written quotes.' }), /cannot contain/);
});

test('a field a pending draft covers (even one only Studio still records) is not offered for Change', () => {
  const c = site();
  const it = planOf(c).items.find(i => i.kind === 'draft');
  const a = answerOne(c, { path: it.path, question: it.question, text: 'Clear written quotes.' });
  const answers = { [it.path]: { question: it.question, value: 'Clear written quotes.' } };
  const ledgerOnly = { abcd1234: { path: 'about.intro', text: 'Clear written quotes.', question: 'q' } };
  assert.deepEqual(listOf(a, ledgerOnly, answers).answered, [], 'the drafted wording is copied into this field');
  assert.equal(listOf(a, {}, answers).answered.length, 1);
});
