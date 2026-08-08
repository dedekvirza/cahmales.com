// Daily subscription expiry check (cron)
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/client';
import { APP } from '@/lib/config';

export const runtime = 'nodejs';
export const maxDuration = 30;

function verifyCron(req: NextRequest) {
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${APP.cronSecret}`;
}

export async function POST(req: NextRequest) {
  if (!verifyCron(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const now = new Date().toISOString();

  const rows = await query<{ id: string }>(
    `UPDATE profiles
     SET subscription_tier = 'free', subscription_status = 'expired'
     WHERE subscription_expires_at < $1 AND subscription_tier != 'free'
     RETURNING id`,
    [now]
  );

  return NextResponse.json({ success: true, expired_count: rows.length });
}
