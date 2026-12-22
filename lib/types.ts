// Shape of content/site.json. lib/content-check.mjs enforces the required parts at build time.

export type BlockId =
  | 'service-areas' | 'reviews' | 'faq' | 'financing' | 'emergency' | 'gallery'
  | 'brands' | 'specials' | 'plans' | 'careers' | 'announcement' | 'blog';

export type Service = {
  slug: string; name: string; short: string; intro: string;
  includes: string[]; signs?: string[]; image?: string | null; imageAlt?: string;
};
export type Area = { slug: string; name: string; intro?: string };
export type Review = { name: string; date?: string; source: string; text: string; topic?: string; stars?: number };
export type Need = { label: string; urgent?: boolean };
/** A blog post. body is Markdown (lib/markdown.mjs); a post with a future date stays hidden until that day. */
export type Post = { slug: string; title: string; date: string; description: string; body: string; image?: string | null; imageAlt?: string };

export type Look = {
  header: 'bar' | 'simple' | 'centered';
  hero: 'split' | 'photo' | 'centered' | 'band';
  cards: 'raised' | 'outlined' | 'flat';
  corners: 'round' | 'soft' | 'sharp';
  sections: 'bands' | 'tinted' | 'clean';
  headings: 'normal' | 'caps';
  type: 'regular' | 'large';
};

export type Content = {
  /** Wording the design agent drafted, by content path, until the owner checks it. */
  drafts?: Record<string, { path: string; text: string; question: string }>;
  blocks: BlockId[];
  theme: {
    /** A pair from lib/blocks.mjs FONTS, or 'custom' with customFonts. */
    fonts: string;
    /** Google font family names, used when fonts is 'custom' (see lib/google-fonts.mjs). */
    customFonts?: { display: string; body: string };
    colors: Record<'brand' | 'dark' | 'action' | 'soft' | 'mist' | 'ink' | 'highlight', string> & { paper?: string };
    /** Design dials; see lib/blocks.mjs DIALS. Missing dials use the first value. */
    look?: Partial<Look>;
  };
  business: {
    name: string; legalName: string; schemaType: string; contactName?: string | null;
    phone: string; phoneE164: string; textable?: boolean; email: string; url: string;
    baseCity: string; region: string; serviceAreaLabel: string; since?: number | null;
    license?: { label: string; number: string } | null; hours: string;
    logo?: string | null; googleReviewsUrl?: string | null;
    /** Owner-confirmed: estimates are free. Unlocks the "free estimate" wording. */
    freeEstimates?: boolean;
    /** The business's own social profiles (https addresses), shown in the footer and given to Google. Keys: lib/blocks.mjs SOCIAL. */
    social?: Partial<Record<'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x' | 'pinterest' | 'linkedin' | 'threads' | 'bluesky' | 'nextdoor', string>>;
  };
  seo: {
    title: string; description: string;
    /** Other pages' Google title and description, set in Site Studio (path → text); the page's own is used when absent. */
    pages?: Record<string, { title?: string; description?: string }>;
  };
  home: {
    badge?: string; headline: string; headlineAccent?: string; intro: string; highlights: string[];
    image?: string | null; imageAlt?: string; aboutTitle: string; aboutText: string;
  };
  promises: { title: string; body: string }[];
  services: Service[];
  about: { title: string; intro: string; paragraphs?: string[]; facts?: string[]; images?: { src: string; alt: string }[] };
  contact: { intro: string; formInbox: string; needs: Need[] };
  areasIntro?: string;
  areas?: Area[];
  reviews?: Review[];
  faq?: { q: string; a: string }[];
  financing?: { intro: string; points?: string[]; applyUrl?: string | null };
  emergency?: { text: string };
  gallery?: { src: string; alt: string; caption?: string }[];
  brands?: { name: string; note?: string }[];
  specials?: { title: string; body?: string; ends: string; terms?: string }[];
  posts?: Post[];
  plans?: { name: string; price?: string | null; includes: string[]; note?: string }[];
  careers?: { intro: string; roles: { title: string; type?: string; body?: string }[]; applyEmail?: string | null };
  announcement?: { text: string; href?: string | null; ends: string };
  redirects?: [string, string][];
};
