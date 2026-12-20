export function deliveryMode(env: Record<string, string | undefined>): 'resend' | 'smtp' | 'none';
export function allowedHosts(siteHost: string | undefined, env: Record<string, string | undefined>): Set<string>;
export function createContactHandler(opts: {
  needs: string[]; inbox: string; siteName: string; siteHost?: string;
  env?: Record<string, string | undefined>;
  send?: (msg: { from: string; to: string; subject: string; text: string; replyTo?: string }) => Promise<void>;
  fetchImpl?: typeof fetch; now?: () => number; limit?: number; windowMs?: number; sendsPerHour?: number; timeoutMs?: number;
}): (req: Request) => Promise<Response>;
