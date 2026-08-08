import { NextRequest, NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { query } from '@/lib/db/client';
import { signIn } from '@/lib/auth/config';

export async function POST(req: NextRequest) {
  try {
    const { email, password, full_name } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email & password required' }, { status: 400 });
    }
    // Check if user already exists
    const existing = await query<{ id: string }>(
      'SELECT id FROM app.users WHERE email = $1', [email]
    );
    if (existing[0]) {
      return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 400 });
    }
    // Hash password and create user
    const password_hash = await hash(password, 12);
    const newUser = await query<{ id: string; email: string; full_name: string }>(
      `INSERT INTO app.users (email, password_hash, full_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, full_name`,
      [email, password_hash, full_name || null]
    );
    if (!newUser[0]) {
      return NextResponse.json({ error: 'Gagal membuat akun' }, { status: 500 });
    }
    // Auto sign-in after registration
    await signIn('credentials', { email, password, redirect: false });
    return NextResponse.json({ success: true, user: { id: newUser[0].id, email: newUser[0].email } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Signup failed' }, { status: 500 });
  }
}
