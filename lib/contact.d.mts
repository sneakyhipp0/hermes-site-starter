export type Request = { need: string; name: string; phone: string; email: string; area: string; message: string };
export const FIELDS: (keyof Request)[];
export function validate(input: Partial<Record<keyof Request, unknown>>, needs: string[]): {
  value: Request; errors: Partial<Record<keyof Request, string>>; ok: boolean;
};
export function requestText(v: Request, siteHost?: string): string;
export function emailSubject(v: Request): string;
export function emailHref(address: string, v: Request, siteHost?: string): string;
export function smsHref(number: string, v: Request, siteHost?: string): string;
