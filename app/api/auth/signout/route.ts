import { NextResponse } from 'next/server';
import { signOut } from '@/lib/auth/config';

export async function POST() {
  await signOut({ redirect: false });
  return NextResponse.json({ success: true });
}