export type PendingDraft = { id: string; path: string; text: string; question: string; current: string | null; changed: boolean };
export const ASK_RE: RegExp;
export const CONTRAST_PAIRS: [string, string, string][];
export function contrast(a: string, b: string): number;
export function imagePaths(c: unknown): string[];
export function findAsks(value: unknown, path?: string): { path: string; question: string }[];
export function checkContent(c: unknown, opts?: { publicDir?: URL }): {
  errors: string[]; asks: { path: string; question: string }[]; drafts: PendingDraft[]; demoImages: string[];
};
export function activeContent<T>(c: T): T;
export const NEED_MAX: number;
export function blend(fg: string, alpha: number, bg: string): string;
export const SECTION_NAMES: Record<string, string>;
export function parsePath(path: string): (string | number)[];
export function getAt(obj: unknown, path: string): unknown;
export function askSection(path: string): string;
export function pendingDrafts(c: unknown): PendingDraft[];
export function demoImages(c: unknown): string[];
