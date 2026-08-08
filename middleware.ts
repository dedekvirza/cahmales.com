import { NextRequest, NextResponse } from 'next/server';

const AUTH_COOKIE = 'next-auth.session-token';

function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
  return atob(padded);
}

function decodeJwtPayload(token: string): any {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[1]));
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const token = req.cookies.get(AUTH_COOKIE)?.value;

  if (token) {
    const payload = decodeJwtPayload(token);
    if (payload && payload.exp && Date.now() < payload.exp * 1000) {
      res.headers.set('x-user-id', payload.sub || '');
      res.headers.set('x-user-email', payload.email || '');
      res.headers.set('x-user-name', payload.name || '');
      res.headers.set('x-is-admin', payload.isAdmin ? 'true' : 'false');
    }
  }

  return res;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/api/generate/:path*',
    '/api/admin/:path*',
    '/api/webhooks/:path*',
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
