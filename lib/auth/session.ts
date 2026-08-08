import { auth } from '@/lib/auth/config';
import { cookies } from 'next/headers';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

/**
 * Get current session user from JWT cookie (server-side).
 * Works in API routes and Server Components.
 * Returns null if not authenticated.
 */
export async function getSession(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;

  return {
    id: (session.user as any).id ?? '',
    email: session.user.email ?? '',
    name: session.user.name ?? '',
    isAdmin: (session.user as any).isAdmin ?? false,
  };
}

/**
 * Require authenticated user. Throws NextResponse 401 if not logged in.
 */
export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    const { NextResponse } = require('next/server');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) as any;
  }
  return session;
}
