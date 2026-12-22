export const BLOCKS: Record<string, { label: string; routes: string[]; data: string }>;
export const FONTS: Record<string, string>;
export const FONT_PAIRS: string[];
export const DIALS: Record<string, string[]>;
export const DEFAULT_LOOK: Record<string, string>;
/** Social networks a site can link to: id -> [label, allowed hosts]. */
export const SOCIAL: Record<'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x' | 'pinterest' | 'linkedin' | 'threads' | 'bluesky' | 'nextdoor', [string, string[]]>;
