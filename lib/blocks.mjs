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
  blog: { label: 'Blog and seasonal tips', routes: ['app/blog'], data: 'posts' },
};

// Social profiles a site can link to (business.social in content/site.json): id -> [label, allowed hosts].
export const SOCIAL = {
  facebook: ['Facebook', ['facebook.com', 'www.facebook.com']],
  instagram: ['Instagram', ['instagram.com', 'www.instagram.com']],
  tiktok: ['TikTok', ['tiktok.com', 'www.tiktok.com']],
  youtube: ['YouTube', ['youtube.com', 'www.youtube.com']],
  x: ['X', ['x.com', 'twitter.com']],
  pinterest: ['Pinterest', ['pinterest.com', 'www.pinterest.com']],
  linkedin: ['LinkedIn', ['linkedin.com', 'www.linkedin.com']],
  threads: ['Threads', ['threads.net', 'www.threads.net', 'threads.com', 'www.threads.com']],
  bluesky: ['Bluesky', ['bsky.app']],
  nextdoor: ['Nextdoor', ['nextdoor.com', 'www.nextdoor.com']],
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

