import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  AUTH_COOKIE_NAME,
  parseAuthCookie,
} from '@/lib/auth/session-cookie';
import {
  canAccessPath,
  getExpiredRedirect,
  isRoleAllowedForPrefix,
} from '@/lib/auth/route-access';

const PROTECTED_PREFIXES = ['/customer', '/admin', '/platform', '/employee'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (!isProtected) return NextResponse.next();

  const session = parseAuthCookie(request.cookies.get(AUTH_COOKIE_NAME)?.value);

  if (!session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!isRoleAllowedForPrefix(session.role, pathname)) {
    return NextResponse.redirect(new URL('/403', request.url));
  }

  const access = canAccessPath(session.role, session.status, pathname);
  if (!access.allowed) {
    if (access.reason === 'expired') {
      const expiredUrl = new URL(getExpiredRedirect(session.role), request.url);
      expiredUrl.searchParams.set('expired', '1');
      return NextResponse.redirect(expiredUrl);
    }
    return NextResponse.redirect(new URL('/403', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/customer/:path*', '/admin/:path*', '/platform/:path*', '/employee/:path*'],
};
