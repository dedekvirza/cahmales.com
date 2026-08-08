import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '@/lib/auth/config';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email & password required' }, { status: 400 });
    }
    const result = await signIn('credentials', {
      email,
      password,
      redirect: false
    });
    if (result?.error) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Signin failed' }, { status: 500 });
  }
}
