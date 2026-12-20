#!/usr/bin/env node
// Owner questions and drafted wording, for Site Studio.
//   node scripts/drafts.mjs list   <site>                 open questions (grouped) and drafts to check
//   node scripts/drafts.mjs plan   <site>                 what the design agent may draft, and the facts it may use
//   node scripts/drafts.mjs apply  <site> <drafts.json>   checks each draft; writes only the ones that pass
//   node scripts/drafts.mjs answer <site> <answer.json>   the owner answers a question, approves/rewrites a draft, or changes an answer
//   node scripts/drafts.mjs suggest <site> <q.json>       one question the agent may suggest wording for, and the facts
//   node scripts/drafts.mjs check  <site> <q.json>        the checker's problems with a suggestion for one question
// <site> is a site made from this starter. Prints one JSON line. Studio-only: not copied into sites.
//
// Honesty: the agent may only word what the business facts already say. A draft that states a
// number, guarantee, licence, rating, time, price or length of time the facts do not contain is
// refused here (not just discouraged in the prompt), and that question stays open for the owner.
// These checks are a safety net, not proof: every draft still waits for the owner's own check,
// and a live build refuses while any is unchecked.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { activeContent, askSection, checkContent, demoImages, findAsks, getAt, parsePath, pendingDrafts } from '../lib/content-check.mjs';

// Only the owner can answer these: facts about the business, its offers and its customers.
const OWNER_ONLY = new Set(['business', 'reviews', 'plans', 'specials', 'financing', 'careers', 'announcement',
  'brands', 'emergency', 'contact', 'redirects', 'theme', 'blocks', 'gallery']);
const PHOTO_KEY = k => k === 'alt' || /Alt$/.test(k);
const WHOLE_MARKER = /^\s*\[\[ASK:[^\]]*\]\]\s*$/;

/** What kind of answer a question needs: 'draft' (agent words it), 'photo' (agent describes a photo) or 'owner'. */
export function askKind(path) {
  const keys = parsePath(path);
  if (OWNER_ONLY.has(keys[0]) && !(keys[0] === 'gallery' && keys.at(-1) === 'alt')) return 'owner';
  if (keys.includes('includes')) return 'owner'; // what a service or plan includes is a fact
  const last = keys.filter(k => typeof k === 'string').pop() ?? '';
  if (last === 'caption') return 'owner';
  return PHOTO_KEY(last) ? 'photo' : 'draft';
}

/** The image a photo question is about (its sibling src/image), or null. Demo pictures are not described. */
export function imageFor(c, path) {
  const keys = parsePath(path);
  const last = keys.pop();
  const parent = keys.length ? getAt(c, keys.map(k => (typeof k === 'number' ? `[${k}]` : `.${k}`)).join('').replace(/^\./, '')) : c;
  if (!parent || typeof parent !== 'object') return null;
  const src = last === 'alt' ? parent.src : parent[String(last).replace(/Alt$/, '')];
  return typeof src === 'string' && /^\/images\/[^/\\]+$/.test(src) && !src.includes('..') && !/^\/images\/demo-/.test(src) ? src : null;
}

/** The business facts the agent may use: the content without open questions or unchecked drafts. */
export function factsOf(c) {
  const active = activeContent(c);
  const unchecked = new Set(pendingDrafts(active).map(d => d.path));
  const strip = (v, path) => {
    if (unchecked.has(path)) return null;
    if (typeof v === 'string') return v.includes('[[ASK:') ? null : v;
    if (Array.isArray(v)) return v.map((x, i) => strip(x, `${path}[${i}]`));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x, path ? `${path}.${k}` : k)]));
    return v;
  };
  const { theme, drafts, redirects, seo, ...rest } = active;
  const out = strip(rest, '');
  // A licence label without its number (still an owner question) is not a licence.
  if (out.business?.license && !(typeof out.business.license.number === 'string' && out.business.license.number.trim())) out.business.license = null;
  return out;
}

// Never in a draft, whatever the facts say: the site already states these from the owner's own
// answers (badges, header, footer), in fixed wording. A draft restating them could only widen them
// ("free estimates and repairs", "licensed in every state").
const NEVER_CLAIMS = [
  [/\bfree\b|no[- ](cost|charge|obligation|fee)|complimentary|without charge|on the house|cost(s)? (you )?nothing|at no (extra |additional )?(cost|charge)|no (extra|additional) (cost|charge|fee)|zero cost|gratis|included in the price/i, 'something free'],
  [/guarant|warrant|promise[sd]? (you )?(that|a refund|your money)|money[- ]back|risk[- ]free/i, 'a guarantee or warranty'],
  [/same[- ]day|next[- ]day|within \w+ (hours?|days?|minutes?)|\bfast|\bquick|\bprompt|on[- ]time|punctual|rapid|right away|immediate|under an? (hour|minute)|within (an? |the )?(hour|day|minute)|respond(s|ing)? (in|within)|response time|turnaround|24 ?hours?/i, 'speed or response time'],
  [/licen[cs]|bonded|\binsur|registered contractor|coverage|\bcovered\b|liability|workers'? comp/i, 'a licence, bond or insurance'],
  [/\byears?\b|decades?|generations?|\bsince\b|long[- ]standing|established|for (a long|some) time|founded|first opened|opened (in|our)/i, 'how long they have been in business'],
];

// Other claims a draft may only make when the facts already state them in words (a safety net, not proof).
const CLAIMS = [
  [/certif|accredit/i, 'a certification'], [/\baward/i, 'an award'], [/\bbbb\b|better business/i, 'a BBB rating'],
  [/family[- ](owned|run|operated)/i, 'family ownership'], [/veteran/i, 'veteran ownership'], [/wom[ae]n[- ]owned/i, 'women ownership'],
  [/locally[- ]owned|local(ly)? (family|business)/i, 'local ownership'], [/24\s*\/\s*7|24-7|around the clock|24 hours|any time of day/i, '24/7 service'],
  [/\bbest\b|#\s*1\b|number one|top[- ]rated|highest[- ]rated|leading|premier/i, 'a ranking'],
  [/\brated\b|\bstars?\b|five[- ]star/i, 'a rating'], [/\breviews\b|reviewed by/i, 'reviews'], [/satisf/i, 'satisfaction'],
  [/cheap|lowest|affordab|discount|competitive(ly)? pric|low pric|budget|save money/i, 'a price claim'],
  [/\$|\bdollars?\b|per (hour|foot|square)|\/hr\b|percent|%/i, 'a price'],
  [/experienc|seasoned/i, 'experience'], [/expert|specialist|\bmaster (plumber|electrician|craftsm)|craftsmanship|skilled|trained/i, 'expertise or training'],
[/eco[- ]friendly|environment|sustainab/i, 'an environmental claim'],
  [/\bclean[- ]?up\b|spotless|tidy/i, 'clean-up'], [/thousands|hundreds|countless|many (customers|clients|homes|jobs)/i, 'a number of customers'],
];

// Contact details: their words and digits are not facts a draft may restate as claims.
const CONTACT_KEYS = new Set(['phone', 'phoneE164', 'email', 'url', 'formInbox', 'applyEmail', 'href', 'src', 'image', 'logo', 'slug', 'googleReviewsUrl']);

/** The facts as text: only the values (never key names), contact details left out, yes/no facts spelled out. */
export function factsText(facts) {
  const words = [];
  const walk = (v, key) => {
    if (CONTACT_KEYS.has(key)) return;
    if (typeof v === 'string') words.push(v);
    else if (typeof v === 'number' && key === 'since') words.push(String(v));
    else if (Array.isArray(v)) v.forEach(x => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(facts, '');
  const b = facts?.business ?? {};
  // The phone number also appears inside sentences ("call (239) 555-0142"): its digits are not facts either.
  const phones = [b.phone, b.phoneE164].filter(x => typeof x === 'string' && x.trim());
  for (let i = 0; i < words.length; i++) for (const ph of phones) words[i] = words[i].split(ph).join(' ');
  if (b.freeEstimates === true) words.push('free estimates at no cost, no obligation');
  if (b.license && typeof b.license === 'object' && typeof b.license.number === 'string' && b.license.number.trim()) words.push('licensed');
  if (Number.isInteger(b.since)) words.push(`since ${b.since}, years`);
  return words.join(' \n ').toLowerCase();
}

const TITLE_KEYS = new Set(['title', 'name', 'q', 'headline', 'aboutTitle', 'badge']);

/**
 * Why a drafted text cannot be used (empty list = fine). ownerText: what the owner wrote for this
 * question when they asked for it to be polished; what it says counts as a fact for this one text.
 */
export function draftProblems(text, path, facts, ownerText = '') {
  if (typeof text !== 'string' || !text.trim()) return ['it is empty'];
  const t = text.trim();
  const out = [];
  const key = parsePath(path).filter(k => typeof k === 'string').pop() ?? '';
  const max = TITLE_KEYS.has(key) ? 70 : PHOTO_KEY(key) ? 160 : 700;
  if (t.length > max) out.push(`it is longer than ${max} characters`);
  if (/[[\]{}<>`⟨⟩]|https?:|www\.|@/.test(t)) out.push('it contains brackets, a link or an email address');
  const own = typeof ownerText === 'string' ? ownerText.toLowerCase() : '';
  const known = factsText(facts) + (own ? ' \n ' + own : '');
  const knownNumbers = new Set(known.match(/\d+/g) ?? []);
  const numbers = (t.match(/\d+/g) ?? []).filter(n => !knownNumbers.has(n));
  if (numbers.length) out.push(`it states a number the business facts do not (${[...new Set(numbers)].join(', ')})`);
  // Emergency service is a fact only when the owner switched the emergency block on.
  const emergency = /emergenc|urgent|after[- ]hours|nights? and weekends/i;
  if (emergency.test(t) && !emergency.test(own) && !(facts && typeof facts === 'object' && facts.emergency))
    out.push('it claims emergency service, which the owner has not switched on');
  for (const [re, what] of NEVER_CLAIMS) if (re.test(t) && !re.test(own)) out.push(`it mentions ${what}, which the site already states from the owner's own answers`);
  for (const [re, what] of CLAIMS) if (re.test(t) && !re.test(known)) out.push(`it claims ${what}, which the business facts do not state`);
  return out;
}

/** Open questions the agent may draft: a whole field that is exactly one question, of a draftable kind. */
function draftableAsks(c) {
  const active = activeContent(c);
  const tracked = new Set(pendingDrafts(c).map(d => d.path));
  return findAsks(active).filter(a => {
    const kind = askKind(a.path);
    if (kind === 'owner') return false;
    const v = getAt(active, a.path);
    if (typeof v !== 'string' || !WHOLE_MARKER.test(v)) return false;
    if (tracked.has(a.path)) return false; // a draft made here before still waits for the owner
    return kind !== 'photo' || !!imageFor(active, a.path);
  }).map(a => ({ ...a, kind: askKind(a.path), section: askSection(a.path) }));
}

/** What the agent may draft, with the image for photo questions, and the facts it may use. */
export function planOf(c) {
  const items = draftableAsks(c);
  for (const it of items) if (it.kind === 'photo') it.image = imageFor(activeContent(c), it.path);
  return { facts: factsOf(c), items };
}

/** One open question the agent may suggest wording for (the owner saves it themselves), with the facts. */
export function suggestOf(c, a) {
  const item = draftableAsks(c).find(i => i.path === a?.path && i.question === a?.question);
  if (!item) throw new Error('That question is no longer open for a suggestion.');
  if (item.kind === 'photo') item.image = imageFor(activeContent(c), item.path);
  return { facts: factsOf(c), item };
}

/** Problems with a suggestion for one question (ownerText: the owner's words it polishes). */
export function checkSuggestion(c, a) {
  const { facts, item } = suggestOf(c, a);
  const text = typeof a.text === 'string' ? a.text.replace(/\s+/g, ' ').trim() : '';
  return { text, problems: draftProblems(text, item.path, facts, typeof a.ownerText === 'string' ? a.ownerText : '') };
}

/**
 * What the owner has answered or approved here (Studio's record, { path: { question } }), with what
 * each field says now, so an answer can be changed later. Gone once the field is a question again.
 */
export function answeredOf(c, answers, drafts = pendingDrafts(c)) {
  // a field any pending draft covers (the site's record or Studio's ledger, where it was put or copied) is not listed
  const tracked = new Set(drafts.flatMap(d => [d.path, ...(d.foundAt ?? foundAt(c, d.text))]));
  const out = [];
  for (const [path, r] of Object.entries(answers && typeof answers === 'object' ? answers : {})) {
    const now = getAt(c, path);
    if (typeof now !== 'string' || now.includes('[[ASK:') || tracked.has(path)) continue;
    out.push({ path, question: typeof r?.question === 'string' ? r.question : '', current: now,
      changed: typeof r?.value === 'string' && r.value !== now, section: askSection(path), at: r?.at ?? null });
  }
  return out;
}

/** Open questions grouped by section (numbered across groups), and drafts waiting for the owner. */
/**
 * ledger: Site Studio's own copy of the draft records ({ id: { path, text, question } }), kept
 * outside the site so an edit that drops content.drafts cannot clear a check. A ledger record
 * missing from content.drafts still counts (orphan: true) until the owner approves it or Undo takes
 * back the run that made it, even if its wording can no longer be found (foundAt: []): an edited
 * copy could still carry the claim, so only the owner can clear it.
 */
export function listOf(c, ledger = {}, answers = {}) {
  const active = activeContent(c);
  const can = new Set(draftableAsks(c).map(a => `${a.path}\n${a.question}`));
  const groups = [];
  let n = 0;
  for (const a of findAsks(active)) {
    const section = askSection(a.path);
    let g = groups.find(x => x.section === section);
    if (!g) groups.push(g = { section, items: [] });
    g.items.push({ ...a, kind: can.has(`${a.path}\n${a.question}`) ? askKind(a.path) : 'owner' });
  }
  for (const g of groups) for (const it of g.items) it.n = ++n;
  const drafts = pendingDrafts(c).map(d => ({ ...d, section: askSection(d.path), foundAt: foundAt(c, d.text) }));
  // Studio's ledger copy is the original: if the site's record under the same id says something
  // else, the original wording is listed separately (altered) so it can never be hidden by an edit.
  const site = new Map(drafts.map(d => [d.id, d]));
  for (const [id, r] of Object.entries(ledger && typeof ledger === 'object' ? ledger : {})) {
    if (!r || typeof r.text !== 'string' || typeof r.path !== 'string') continue;
    const same = site.get(id);
    if (same && same.text === r.text && same.path === r.path && !r.rejected) continue;
    const where = foundAt(c, r.text);
    // Wording the owner rewrote (rejected) only matters while some version of it is still on the site.
    if (r.rejected && !where.length) continue;
    const now = getAt(c, r.path);
    const current = typeof now === 'string' ? now : null;
    drafts.push({ id, path: r.path, text: r.text, question: typeof r.question === 'string' ? r.question : '', current,
      changed: true, orphan: true, altered: !!same, rejected: !!r.rejected, section: askSection(r.path), foundAt: where });
  }
  return { open: n, groups, drafts, draftable: can.size, demoImages: demoImages(c), answered: answeredOf(c, answers, drafts) };
}

// Copies are matched ignoring case, punctuation, spacing and hyphens ("On-site repairs." and
// "onsite Repairs!" are the same copy).
const looseText = t => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Every field (other than the drafts record) whose text contains this wording, loosely matched. */
export function foundAt(c, text) {
  const out = [];
  const needle = looseText(text);
  const walk = (v, path) => {
    if (typeof v === 'string') {
      const hay = looseText(v);
      // the whole draft inside the field, or a substantial piece of the draft (a shortened copy)
      if (needle && (hay.includes(needle) || (hay.length >= 16 && needle.includes(hay)))) out.push(path);
    }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (path || k !== 'drafts') walk(x, path ? `${path}.${k}` : k);
  };
  walk(c, '');
  return out;
}

/** Everything that must be done before the public can see this content (the build guard's list). */
export function gateOf(c) {
  const r = checkContent(c);
  return {
    errors: r.errors.filter(e => !e.startsWith('Image ')),
    unfinished: [
      ...r.asks.map(a => `owner question: ${a.question}`),
      ...r.drafts.map(d => `drafted text the owner has not checked (${askSection(d.path)})`),
      ...r.demoImages.map(src => `demo picture still in use: ${src}`),
    ],
  };
}

const newId = drafts => { let id; do id = randomBytes(4).toString('hex'); while (Object.hasOwn(drafts, id)); return id; };

/** Sets an existing string field (never creates paths, never touches prototypes). */
function setAt(c, path, value) {
  const keys = parsePath(path);
  if (!keys.length || typeof getAt(c, path) !== 'string') throw new Error('That text is not on the site any more.');
  const last = keys.pop();
  let v = c;
  for (const k of keys) v = v[k];
  v[last] = value;
}

const marker = q => new RegExp(`\\[\\[ASK:\\s*${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\]\\]`);

/** Puts text where the question's marker is (the first one with that question in that field). */
function fillMarker(c, path, question, text) {
  const v = getAt(c, path);
  if (typeof v !== 'string') return null;
  const re = marker(question);
  if (!re.test(v)) return null;
  const next = WHOLE_MARKER.test(v) ? text : v.replace(re, () => text);
  setAt(c, path, next);
  return next;
}

/** The owner's own words: plain text, no markers. */
export function ownerTextProblem(text) {
  if (typeof text !== 'string' || !text.trim()) return 'Write an answer first.';
  if (text.length > 2000) return 'That answer is longer than 2000 characters.';
  if (/\[\[|\]\]|⟨|⟩/.test(text)) return 'Answers cannot contain [[ ]] or ⟨ ⟩.';
  return null;
}

const plainDrafts = c => (c.drafts && typeof c.drafts === 'object' && !Array.isArray(c.drafts) ? c.drafts : {});

/** Applies checked drafts ([{ path, question, text }]). Returns { content, applied, refused }. */
export function applyDrafts(c, drafts) {
  const next = structuredClone(c);
  const plan = planOf(c);
  const applied = [], refused = [];
  next.drafts = { ...plainDrafts(next) };
  const done = new Set();
  for (const d of Array.isArray(drafts) ? drafts : []) {
    const item = plan.items.find(i => i.path === d?.path && i.question === d?.question);
    if (!item || done.has(item.path)) { refused.push({ path: d?.path, question: d?.question, why: ['that question is not open for drafting'] }); continue; }
    const text = typeof d.text === 'string' ? d.text.replace(/\s+/g, ' ').trim() : '';
    const why = draftProblems(text, item.path, plan.facts);
    if (why.length) { refused.push({ path: item.path, question: item.question, why }); continue; }
    if (fillMarker(next, item.path, item.question, text) === null) { refused.push({ path: item.path, question: item.question, why: ['the question was answered meanwhile'] }); continue; }
    const id = newId(next.drafts);
    next.drafts[id] = { path: item.path, text, question: item.question };
    done.add(item.path);
    applied.push({ id, path: item.path, question: item.question, text });
  }
  if (!Object.keys(next.drafts).length) delete next.drafts;
  return { content: next, applied, refused };
}

/**
 * The owner acts on one item:
 *   { path, question, text }  answers an open question (must be listed as open right now)
 *   { id, approve: true, seen, seenCurrent }  approves drafted wording: seen = the drafted text and
 *     seenCurrent = what was in its field (or null), exactly as the owner was shown them
 *   { id, text, seen, seenCurrent }  rewrites drafted wording in their own words (only while it is
 *     still unchanged where it was put)
 *   { change: true, path, text, seen }  changes an earlier answer: seen = what the field said when
 *     the owner was shown it (Studio only sends paths the owner answered or approved)
 */
export function answerOne(c, a) {
  const next = structuredClone(c);
  if (a?.change === true) {
    const now = getAt(c, a.path);
    if (typeof now !== 'string' || now.includes('[[ASK:')) throw new Error('That answer is not on the site any more.');
    if (pendingDrafts(c).some(d => d.path === a.path || foundAt(c, d.text).includes(a.path))) throw new Error('That text has drafted wording waiting for a check; check it first.');
    if (a.seen !== now) throw new Error('That text changed since you looked at it. Reload Owner questions and check it again.');
    const problem = ownerTextProblem(a.text);
    if (problem) throw new Error(problem);
    setAt(next, a.path, a.text.trim());
    return next;
  }
  if (typeof a?.question === 'string' && a.id == null) { // an open question (its text may be blank)
    if (!findAsks(activeContent(c)).some(x => x.path === a.path && x.question === a.question)) throw new Error('That question is no longer open.');
    const problem = ownerTextProblem(a.text);
    if (problem) throw new Error(problem);
    if (fillMarker(next, a.path, a.question, a.text.trim()) === null) throw new Error('That question is no longer open.');
    return next;
  }
  const draft = pendingDrafts(c).find(d => d.id === a?.id);
  if (!draft) throw new Error('That drafted text is no longer waiting for a check.');
  // The owner's action covers exactly what they were shown.
  if (a.seen !== draft.text || (a.seenCurrent ?? null) !== draft.current)
    throw new Error('That text changed since you looked at it. Reload Owner questions and check it again.');
  if (a.approve !== true) {
    if (draft.changed) throw new Error('This draft was moved or changed after Claude wrote it, so it cannot be rewritten here. Approve the wording, or change the text where it is now through the chat.');
    // A rewrite replaces one spot; a copy anywhere else would stay unchecked.
    if (foundAt(c, draft.text).some(p => p !== draft.path)) throw new Error('This drafted wording also appears elsewhere on the site, so a rewrite here would leave those copies unchecked. Approve the wording, or change the other copies through the chat first.');
    const problem = ownerTextProblem(a.text);
    if (problem) throw new Error(problem);
    setAt(next, draft.path, a.text.trim());
  }
  delete next.drafts[draft.id];
  if (!Object.keys(next.drafts).length) delete next.drafts;
  return next;
}

// Refuse a write that would break the content (e.g. text where a date must go).
function saveChecked(file, before, after) {
  const had = new Set(checkContent(before).errors);
  const added = checkContent(after).errors.filter(e => !had.has(e));
  if (added.length) throw new Error(`That would break the site's content: ${added.join(' ')}`);
  const tmp = `${file}.${process.pid}-${randomBytes(4).toString('hex')}.tmp`;
  try {
    writeFileSync(tmp, JSON.stringify(after, null, 2) + '\n');
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, site, input] = process.argv.slice(2);
  try {
    const file = join(resolve(site ?? ''), 'content', 'site.json');
    if (!site || !existsSync(file)) throw new Error('No content/site.json in that folder: it is not a site made from the starter.');
    const c = JSON.parse(readFileSync(file, 'utf8'));
    const read = () => JSON.parse(readFileSync(input, 'utf8'));
    let out;
    if (cmd === 'list') out = listOf(c, input ? read() : {}, process.argv[5] ? JSON.parse(readFileSync(process.argv[5], 'utf8')) : {});
    else if (cmd === 'suggest') out = suggestOf(c, read());
    else if (cmd === 'check') out = checkSuggestion(c, read());
    else if (cmd === 'gate') out = gateOf(c);
    else if (cmd === 'plan') out = planOf(c);
    else if (cmd === 'apply') {
      const r = applyDrafts(c, read().drafts);
      if (r.applied.length) saveChecked(file, c, r.content);
      out = { applied: r.applied, refused: r.refused };
    } else if (cmd === 'answer') {
      const a = read();
      saveChecked(file, c, answerOne(c, a));
      const after = JSON.parse(readFileSync(file, 'utf8'));
      // value: what the answered field says now (Studio keeps it to offer "Change" later)
      const draft = a?.id != null ? pendingDrafts(c).find(d => d.id === a.id) : null;
      const path = draft ? draft.path : a?.path;
      out = { ...listOf(after), path: typeof path === 'string' ? path : null, value: typeof path === 'string' ? (getAt(after, path) ?? null) : null };
    } else throw new Error('Use list, plan, suggest, check, apply or answer.');
    console.log(JSON.stringify(out));
  } catch (e) {
    console.log(JSON.stringify({ error: e.message }));
    process.exitCode = 1;
  }
}
