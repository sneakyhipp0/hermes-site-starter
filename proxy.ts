import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Every page address on these sites is lowercase. An old link with capitals (/About, /Services)
// is sent permanently to the lowercase address, so it reaches the page instead of a 404.
// (Next.js matches next.config redirects without regard to case, so a redirect from /About to
// /about there would loop; those run before this, so /About-Us still goes to its own target.)
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === pathname.toLowerCase()) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = pathname.toLowerCase();
  return NextResponse.redirect(url, 308);
}

// Pages only: not Next.js's own files, the API, or files with an extension (images keep their names).
export const config = {
  matcher: ['/((?!_next/|api/|.*\\.[A-Za-z0-9]+$).*)'],
};
