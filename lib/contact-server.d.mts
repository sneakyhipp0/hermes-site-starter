export function deliveryMode(env: Record<string, string | undefined>): 'resend' | 'smtp' | 'none';
export function allowedHosts(siteHost: string | undefined, env: Record<string, string | undefined>): Set<string>;
export function createContactHandler(opts: {
  needs: string[]; inbox: string; siteName: string; siteHost?: string;
  env?: Record<string, string | undefined>;
  send?: (msg: { from: string; to: string; subject: string; text: string; replyTo?: string }) => Promise<void>;
  fetchImpl?: typeof fetch; now?: () => number; limit?: number; windowMs?: number; sendsPerHour?: number; timeoutMs?: number;
  /** Called after a real send (not the spam trap or a preview), e.g. to count it; its errors are ignored. */
  onSent?: (req: Request) => unknown;
}): (req: Request) => Promise<Response>;
