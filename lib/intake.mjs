// Site Studio's New-site wizard answers -> a complete content/site.json for scripts/assemble.mjs.
// Only facts the owner gave are stated. Everything else is an owner question ([[ASK: ...]]),
// which shows on the preview as "to confirm" and blocks going live until answered.
// The design agent may later replace questions and plain wording with drafts.
import { BLOCKS, SOCIAL } from './blocks.mjs';
import { LOOKS } from './looks.mjs';
import { TRADES } from './trades.mjs';
import { redirectsFor } from './redirects.mjs';

// Owner text inside a question must not end the marker early (a "]" would hide it from the launch check).
const ask = q => `[[ASK: ${String(q).replace(/\[|\]/g, '')}]]`;
const clean = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
// Social profiles from the wizard's brand check: only https addresses on each network's own site.
const socialOf = v => {
  if (!v || typeof v !== 'object') return null;
  const out = {};
  for (const [k, url] of Object.entries(v)) {
    const net = SOCIAL[k];
    let host = '';
    try { host = new URL(String(url)).hostname; } catch { continue; }
    if (net && String(url).startsWith('https://') && net[1].includes(host)) out[k] = String(url);
  }
  return Object.keys(out).length ? out : null;
};
export const slugify = s => clean(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
// Text the owner published themselves (old-site import): no marker brackets, tidy spacing.
const plain = v => clean(v).replace(/\[\[|\]\]|⟨|⟩/g, '');
// The opening of their about text for the home page: whole sentences, at most about 420 characters.
const opening = t => { let out = ''; for (const x of t.split(/(?<=[.!?])\s+/)) { if (out && (out + ' ' + x).length > 420) break; out = out ? out + ' ' + x : x; } return out; };
const listText = items => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** A US phone number as (555) 123-4567 and +15551234567, or null. */
export function usPhone(raw) {
  const d = String(raw ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (d.length !== 10) return null;
  return { phone: `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`, phoneE164: `+1${d}` };
}

/** Problems with the answers that stop a site being made (plain English, for the wizard). */
const own = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k);
const isText = v => v === undefined || v === null || typeof v === 'string';
const textList = v => v === undefined || (Array.isArray(v) && v.every(x => typeof x === 'string'));

export function intakeErrors(a = {}) {
  const errors = [];
  if (!a || typeof a !== 'object' || Array.isArray(a)) return ['The answers are missing.'];
  if (!clean(a.name)) errors.push('The business name is needed.');
  else if (!slugify(a.name)) errors.push('The business name needs at least one letter or number.');
  if (!own(TRADES, a.trade)) errors.push('Pick a trade (or "Other local service").');
  // "Other": the owner says what the business does; a service's name is not the same thing ("Timber in London").
  else if (a.trade === 'other' && !clean(a.tradeLabel)) errors.push('Say what the business does, in a few words (like "Windows and doors").');
  else if (a.trade === 'other' && clean(a.tradeLabel).length > 60) errors.push('What the business does should be a few words (at most 60 characters).');
  // It is the headline: real words only (no hidden or direction-changing characters, no [[ ]] markers).
  else if (a.trade === 'other' && (!/[\p{L}\p{N}]/u.test(a.tradeLabel) || /\[\[|\]\]|[\p{Cc}\p{Cf}]/u.test(a.tradeLabel)))
    errors.push('What the business does must be ordinary words (like "Windows and doors").');
  if (!usPhone(a.phone)) errors.push('The phone number needs 10 digits, like (239) 555-0142.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(a.email))) errors.push('The email address does not look right.');
  if (!clean(a.city)) errors.push('The town the business is based in is needed.');
  if (!/^[A-Za-z]{2}$/.test(clean(a.region))) errors.push('The state needs its two-letter code, like FL.');
  const since = clean(String(a.since ?? ''));
  if (since && !(/^\d{4}$/.test(since) && Number(since) > 1800 && Number(since) <= new Date().getFullYear()))
    errors.push('The year started should be a year like 2011 (or left blank).');
  for (const k of ['tradeLabel', 'hours', 'contactName', 'legalName', 'domain', 'serviceAreaLabel', 'logo'])
    if (!isText(a[k])) errors.push(`${k} must be text.`);
  if (a.license != null && (typeof a.license !== 'object' || !isText(a.license.number) || !isText(a.license.label))) errors.push('The license must be a label and a number.');
  if (!textList(a.areas)) errors.push('The towns must be a list of names.');
  if (!textList(a.blocks)) errors.push('The blocks must be a list.');
  if (!textList(a.logoColors)) errors.push('The logo colours must be a list.');
  if (a.services !== undefined && !(Array.isArray(a.services) && a.services.every(x => typeof x === 'string'
    || (x && typeof x === 'object' && typeof x.name === 'string' && isText(x.short) && textList(x.includes)))))
    errors.push('Each service needs a name (and optional short text and included items).');
  if (a.photos !== undefined && !(Array.isArray(a.photos) && a.photos.every(x => x && typeof x === 'object' && typeof x.file === 'string' && isText(x.alt) && isText(x.group))))
    errors.push('Each photo needs a file name (and an optional description).');
  if (a.redirects !== undefined && !(Array.isArray(a.redirects) && a.redirects.every(r => Array.isArray(r) && r.length === 2 && r.every(x => typeof x === 'string' && x.startsWith('/')))))
    errors.push('Each redirect must be ["/old-page", "/new-page"].');
  // From the old-site import: the owner's own published words, real reviews and old page addresses.
  if (!isText(a.about) || clean(a.about).length > 4000) errors.push('The about text must be text, at most 4000 characters.');
  if (a.reviews !== undefined && !(Array.isArray(a.reviews) && a.reviews.length <= 30 && a.reviews.every(r => r && typeof r === 'object'
    && typeof r.name === 'string' && clean(r.name) && typeof r.text === 'string' && clean(r.text) && clean(r.text).length <= 2000 && isText(r.date) && isText(r.source))))
    errors.push('Each review needs the reviewer name and the review text (at most 30 reviews).');
  if (a.oldPages !== undefined && !(Array.isArray(a.oldPages) && a.oldPages.length <= 500 && a.oldPages.every(o => o && typeof o === 'object' && typeof o.path === 'string' && isText(o.title))))
    errors.push('The old website pages must be a list of addresses.');
  if (a.domain && !/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+\/?$/i.test(clean(a.domain))) errors.push('The website address should look like example.com (or be left blank).');
  if (Array.isArray(a.blocks)) for (const b of a.blocks) if (!own(BLOCKS, b)) errors.push(`Unknown block "${b}".`);
  if (a.look && !own(LOOKS, a.look)) errors.push(`Unknown look "${a.look}".`);
  return errors;
}

/** The project folder name for a business. */
export const siteSlug = a => slugify(a.name) || 'new-site';

/**
 * The site spec for the answers. Returns { spec, questions } where questions counts the
 * owner questions left in it. Throws with the list of problems if the answers are not enough.
 */
export function specFromIntake(a) {
  const errors = intakeErrors(a);
  if (errors.length) throw new Error(errors.join('\n'));
  const trade = TRADES[a.trade];
  const name = clean(a.name), city = clean(a.city), region = clean(a.region).toUpperCase();
  const { phone, phoneE164 } = usPhone(a.phone);
  const textable = !!a.textable;
  const since = clean(String(a.since ?? '')) ? Number(clean(String(a.since))) : null;
  const licenseNumber = clean(a.license?.number);
  const areas = [...new Set((a.areas ?? []).map(clean).filter(Boolean))];
  if (!areas.length) areas.push(city);
  // The towns the owner listed, named as they are (no "nearby areas" they did not mention).
  const serviceAreaLabel = clean(a.serviceAreaLabel) || (areas.length <= 3 ? listText(areas) : `${areas.slice(0, 2).join(", ")} and ${areas.length - 2} more towns`);
  const domain = clean(a.domain).replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase();
  const slug = siteSlug(a);
  const callOrText = textable ? 'Call or text' : 'Call';

  // Services: the owner's list (names and short lines); preset details where the name matches.
  // What each service includes is stated only when the owner confirmed it in the wizard
  // (answers.services[].includes); otherwise it is an owner question.
  const wanted = (Array.isArray(a.services) ? a.services : trade.services.map(s => ({ name: s.name })))
    .map(s => (typeof s === 'string' ? { name: s } : s))
    .map(s => ({ name: clean(s.name), short: clean(s.short), includes: Array.isArray(s.includes) ? s.includes.map(clean).filter(Boolean) : [] }))
    .filter(s => s.name);
  const used = new Set();
  const services = wanted.map(s => {
    let sl = slugify(s.name) || 'service';
    while (used.has(sl)) sl += '-2';
    used.add(sl);
    return {
      slug: sl, name: s.name,
      short: s.short || ask(`one line describing ${s.name}`),
      intro: s.short ? `${s.short} ${callOrText} ${phone} to ask about ${s.name.toLowerCase()} in ${serviceAreaLabel}.` : ask(`two or three sentences about ${s.name}`),
      includes: s.includes.length ? s.includes : [ask(`what ${s.name} includes`)],
      image: null, imageAlt: '',
    };
  });
  if (!services.length) services.push({ slug: 'services', name: ask('main service'), short: ask('one line about the main service'), intro: ask('two or three sentences about the main service'), includes: [ask('what the main service includes')], image: null, imageAlt: '' });

  const blocks = [...new Set(a.blocks ?? trade.blocks)].filter(b => own(BLOCKS, b));
  // Their old About text, as they published it (split into its paragraphs).
  const aboutParas = (typeof a.about === 'string' ? a.about.split(/\n+/) : []).map(plain).filter(Boolean).slice(0, 4);
  const look = own(LOOKS, a.look) ? a.look : trade.look;
  const L = LOOKS[look];
  const names = services.map(s => s.name).filter(n => !n.startsWith('[['));
  // "Other": the owner says what they do (e.g. "Pool Care"); otherwise their first service names it.
  const label = a.trade === 'other' ? clean(a.tradeLabel) : trade.label;
  const noun = a.trade === 'other' ? `${label.toLowerCase()} business` : trade.noun;
  const facts = [
    `Based in ${city}, ${region}`,
    ...(since ? [`In business since ${since}`] : []),
    ...(licenseNumber ? [`${clean(a.license.label) || trade.license || 'Licensed'} ${licenseNumber}`] : []),
  ];

  const spec = {
    blocks,
    theme: { fonts: L.fonts, colors: { ...L.colors }, look: { ...L.look } },
    business: {
      name, legalName: clean(a.legalName) || name, schemaType: trade.schemaType,
      contactName: clean(a.contactName) || null, phone, phoneE164, textable,
      email: clean(a.email), url: domain ? `https://${domain}` : `https://${slug}.example.com`,
      baseCity: city, region, serviceAreaLabel, since,
      license: licenseNumber ? { label: clean(a.license.label) || trade.license || 'License', number: licenseNumber }
        : trade.license ? { label: trade.license, number: ask(`${trade.license.toLowerCase()} number (or say there is none)`) } : null,
      hours: clean(a.hours) || ask('opening hours'),
      logo: null, googleReviewsUrl: null, freeEstimates: !!a.freeEstimates,
      ...(socialOf(a.social) ? { social: socialOf(a.social) } : {}),
    },
    seo: {
      title: `${name} | ${label} in ${city}, ${region}`,
      description: `${name}: ${names.length ? listText(names.slice(0, 3)).toLowerCase() : label.toLowerCase()} in ${serviceAreaLabel}. ${callOrText} ${phone}.`,
    },
    home: {
      badge: `Serving ${serviceAreaLabel}`,
      headline: `${label} in ${city}`,
      headlineAccent: null,
      intro: `${name} is a ${noun} serving ${serviceAreaLabel}. ${callOrText} ${phone}${a.freeEstimates ? ' for a free estimate' : ''}.`,
      highlights: [...(since ? [`In business since ${since}`] : []), ...(licenseNumber ? ['Licensed'] : []), ...(a.freeEstimates ? ['Free estimates'] : []), `Serving ${serviceAreaLabel}`],
      image: null, imageAlt: '',
      aboutTitle: `About ${name}`,
      aboutText: aboutParas.length ? opening(aboutParas[0]) : ask(`two sentences about who ${name} is and why customers choose them`),
    },
    promises: [1, 2, 3].map(n => ({ title: ask(`promise ${n} to customers (a short title)`), body: ask(`what promise ${n} means for customers`) })),
    services,
    about: {
      title: `About ${name}`,
      intro: `${name} is a ${noun} based in ${city}, ${region}, serving ${serviceAreaLabel}.`,
      paragraphs: aboutParas.length ? aboutParas : [ask(`the story of ${name}: who runs it and how they work`)],
      facts, images: [],
    },
    contact: {
      intro: `${callOrText} ${phone}, or send a request with this form and we'll get back to you.`,
      formInbox: clean(a.email),
      needs: [...trade.needs.map((label, i) => ({ label, ...(/urgent/i.test(label) ? { urgent: true } : {}) })), ...(trade.needs.includes('Something else') ? [] : [{ label: 'Something else' }])],
    },
  };

  // Blocks that need content: real content only, so each starts as owner questions.
  if (blocks.includes('service-areas')) {
    spec.areasIntro = `${name} is based in ${city} and serves ${serviceAreaLabel}.`;
    const seen = new Set();
    spec.areas = areas.map(n => {
      let s = slugify(n) || 'area';
      while (seen.has(s)) s += '-2';
      seen.add(s);
      return { slug: s, name: n, intro: ask(`a sentence about working in ${n}`) };
    });
  }
  // Real reviews from their old site keep the reviewer's name and exact words; a missing date or
  // source stays an owner question (reviews are shown only with both).
  const imported = Array.isArray(a.reviews) ? a.reviews.map(r => ({ name: plain(r.name), date: plain(r.date) || ask('review date'),
    source: plain(r.source) || ask(`where ${plain(r.name)}'s review was posted (Google, Facebook…)`), text: plain(r.text) })) : [];
  if (blocks.includes('reviews') && imported.length) spec.reviews = imported;
  else if (blocks.includes('reviews')) spec.reviews = [{ name: ask('reviewer name (as shown publicly)'), date: ask('review date'), source: ask('where the review was posted (Google, Facebook…)'), text: ask('the review text, copied exactly') }];
  if (blocks.includes('faq')) spec.faq = [{ q: ask('a question customers often ask'), a: ask('the answer') }];
  if (blocks.includes('financing')) spec.financing = { intro: ask('what financing is offered and through whom'), points: [ask('one thing customers should know about financing')], applyUrl: null };
  if (blocks.includes('emergency')) spec.emergency = { text: `Urgent problem? ${callOrText} ${phone}.` };
  // Placeholder pictures until real job photos are added (the wizard's photos replace them).
  if (blocks.includes('gallery')) spec.gallery = [1, 2].map(n => ({ src: `/images/demo-gallery-${n}.svg`, alt: 'Placeholder picture', caption: ask('replace with real job photos') }));
  if (blocks.includes('brands')) spec.brands = [{ name: ask('a brand the business works on'), note: ask('what they do with that brand') }];
  if (blocks.includes('specials')) spec.specials = [];
  if (blocks.includes('blog')) spec.posts = [];
  if (blocks.includes('plans')) spec.plans = [{ name: ask('plan name'), price: null, includes: [ask('what the plan includes')], note: ask('who the plan is for') }];
  if (blocks.includes('careers')) spec.careers = { intro: ask('a sentence about working at the company'), roles: [], applyEmail: clean(a.email) };
  if (blocks.includes('announcement')) spec.announcement = { text: ask('the announcement'), href: null, ends: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) };
  // Redirects the owner gave, then one for each old-site page (matched to its new page).
  const given = Array.isArray(a.redirects) ? a.redirects : [];
  const taken = new Set(given.map(r => r[0]));
  spec.redirects = [...given, ...redirectsFor(spec, a.oldPages).filter(r => !taken.has(r[0]))];

  const questions = (JSON.stringify(spec).match(/\[\[ASK:/g) ?? []).length;
  return { spec, questions };
}
