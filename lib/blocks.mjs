// The optional building blocks. The assemble script removes the routes of every
// block a site does not use; the rest of the site reads `has(block)` from the content.

export const BLOCKS = {
  'service-areas': { label: 'Service areas', routes: ['app/service-areas'], data: 'areas' },
  reviews: { label: 'Reviews', routes: ['app/reviews'], data: 'reviews' },
  faq: { label: 'FAQ', routes: ['app/faq'], data: 'faq' },
  financing: { label: 'Financing', routes: ['app/financing'], data: 'financing' },
  emergency: { label: 'Emergency / 24-7 banner', routes: [], data: 'emergency' },
  gallery: { label: 'Gallery', routes: ['app/gallery'], data: 'gallery' },
  brands: { label: 'Brands serviced', routes: ['app/brands'], data: 'brands' },
  specials: { label: 'Specials and coupons', routes: ['app/specials'], data: 'specials' },
  plans: { label: 'Maintenance plans', routes: ['app/maintenance-plans'], data: 'plans' },
  careers: { label: 'Careers', routes: ['app/careers'], data: 'careers' },
  announcement: { label: 'Announcement bar', routes: [], data: 'announcement' },
};

// Font pairs (lib/fonts/<id>.ts). New sites keep all of them so a remix can switch.
export const FONTS = {
  'jakarta-inter': 'Plus Jakarta Sans + Inter (friendly, modern)',
  barlow: 'Barlow (sturdy, practical)',
  'fraunces-source': 'Fraunces + Source Sans (classic, warm)',
  'oswald-source': 'Oswald + Source Sans (bold, condensed)',
  'grotesk-inter': 'Space Grotesk + Inter (clean, technical)',
};
export const FONT_PAIRS = Object.keys(FONTS);

// Design dials (theme.look in content/site.json). The first value of each is the default.
export const DIALS = {
  header: ['bar', 'simple', 'centered'],
  hero: ['split', 'photo', 'centered', 'band'],
  cards: ['raised', 'outlined', 'flat'],
  corners: ['round', 'soft', 'sharp'],
  sections: ['bands', 'tinted', 'clean'],
  headings: ['normal', 'caps'],
  type: ['regular', 'large'],
};
export const DEFAULT_LOOK = Object.fromEntries(Object.entries(DIALS).map(([k, v]) => [k, v[0]]));

