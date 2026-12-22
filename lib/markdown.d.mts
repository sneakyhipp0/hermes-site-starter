export type Inline = { t: 'text' | 'b' | 'i' | 'a'; text: string; href?: string };
export type MdBlock = { type: 'h2'; parts: Inline[] } | { type: 'h3'; parts: Inline[] } | { type: 'p'; parts: Inline[] } | { type: 'ul'; items: Inline[][] } | { type: 'ol'; items: Inline[][] };
export function inline(src: string): Inline[];
export function parseMarkdown(md: string): MdBlock[];
export function plainText(md: string): string;
