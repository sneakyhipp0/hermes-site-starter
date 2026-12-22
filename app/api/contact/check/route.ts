import { createFormCheck } from '@/lib/form-check.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Site Studio's daily form check: logs in to the form's email account and sends nothing.
// Answers 404 unless Studio's STUDIO_CHECK_TOKEN is set on Vercel and sent with the request. See lib/form-check.mjs.
const check = createFormCheck();

export async function GET(req: Request) {
  return check(req);
}
