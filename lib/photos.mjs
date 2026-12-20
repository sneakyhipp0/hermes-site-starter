// Where the New-site wizard's photos go: the first on the home page, each service page the photo
// that is about that service (by the section it sat in on the old website, or its description),
// a few on the About page, and all of them in the gallery. A service gets a photo only when it
// clearly fits; otherwise none (a wrong picture would mislead customers).

const STOP = new Set(['photo', 'photos', 'picture', 'pictures', 'image', 'images', 'our', 'work', 'gallery', 'the', 'and',
  'of', 'in', 'a', 'an', 'for', 'with', 'from', 'next', 'previous', 'more', 'see', 'view', 'recent', 'project', 'projects']);
const stem = w => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
// Owner questions ([[ASK: ...]]) are not descriptions: their words never count.
const words = s => String(s ?? '').replace(/\[\[[^\]]*\]\]/g, ' ').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem);

/**
 * How well a photo fits a service (0 = not at all). others: the other services' names. The words
 * that set this service apart from the others (Timber in "Timber Windows" next to "Aluminium
 * Windows") must all be in the photo's section name or description, and a photo that names a
 * word only another service has is about that service instead.
 */
export function photoFit(service, photo, others = []) {
  const name = [...new Set(words(service))];
  if (!name.length) return 0;
  const otherWords = new Set(others.flatMap(o => words(o)));
  const own = name.filter(w => !otherWords.has(w));
  const key = own.length ? own : name;
  const group = new Set(words(photo.group)), alt = new Set(words(photo.alt));
  // Words that belong to other services only (not shared with this one).
  const elsewhere = [...otherWords].filter(w => !name.includes(w));
  // At least half of the service's own name must be there too ("repair" alone is not a roof repair).
  if (name.filter(w => group.has(w) || alt.has(w)).length < name.length / 2) return 0;
  if (key.every(w => group.has(w))) {
    // The photo's own section names this service: that decides (an aluminium sliding door in
    // "Aluminium photos" is still an aluminium photo), unless the section also names another.
    if (elsewhere.some(w => group.has(w))) return 0;
  } else {
    // No section to go by: the description must name this service and no other.
    if (!key.every(w => group.has(w) || alt.has(w))) return 0;
    if (elsewhere.some(w => group.has(w) || alt.has(w))) return 0;
  }
  return name.filter(w => group.has(w)).length * 2 + name.filter(w => alt.has(w)).length;
}

/**
 * Puts photos ([{ src, alt, group? }], alt already filled or a question) on the spec's pages.
 * Mutates spec: home.image, services[].image, about.images, gallery.
 */
export function placePhotos(spec, photos, { gallery = true } = {}) {
  if (!photos.length) return spec;
  spec.home.image = photos[0].src;
  spec.home.imageAlt = photos[0].alt;
  const names = (spec.services ?? []).map(s => (typeof s.name === 'string' && !s.name.startsWith('[[') ? s.name : null));
  const onService = new Set(); // each photo on one service page at most
  (spec.services ?? []).forEach((s, i) => {
    if (!names[i]) return;
    const others = names.filter((n, j) => n && j !== i);
    const best = photos.filter(p => !onService.has(p.src)).map(p => ({ p, fit: photoFit(names[i], p, others) }))
      .filter(x => x.fit > 0).sort((a, b) => b.fit - a.fit)[0];
    if (best) { s.image = best.p.src; s.imageAlt = best.p.alt; onService.add(best.p.src); }
  });
  // The About page: up to three job photos not used elsewhere (or the first ones if that is all).
  const spare = photos.filter(p => p.src !== photos[0].src && !onService.has(p.src));
  const about = (spare.length ? spare : photos).slice(0, 3);
  if (spec.about) spec.about.images = about.map(p => ({ src: p.src, alt: p.alt }));
  if (gallery && spec.blocks?.includes('gallery')) spec.gallery = photos.map(p => ({ src: p.src, alt: p.alt, caption: '' }));
  return spec;
}
