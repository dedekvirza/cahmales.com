// Midtrans webhook (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/client';
import { midtrans } from '@/lib/midtrans/client';

export const runtime = 'nodejs';

function mapStatus(s: string): string {
  const map: Record<string, string> = {
    capture: 'paid', settlement: 'paid', pending: 'pending',
    deny: 'failed', cancel: 'cancelled', expire: 'expired', refund: 'refunded'
  };
  return map[s] || 'pending';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { order_id, status_code, gross_amount, signature_key, transaction_status, payment_type } = body;

    const isValid = midtrans.verifySignature(order_id, status_code, gross_amount, signature_key);
    if (!isValid) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });

    const newStatus = mapStatus(transaction_status);
    await query(
      `UPDATE subscriptions SET status = $2, payment_method = $3 WHERE midtrans_order_id = $1`,
      [order_id, newStatus, payment_type]
    );

    if (transaction_status === 'settlement' || transaction_status === 'capture') {
      await query(
        `UPDATE profiles
         SET subscription_tier = (SELECT tier FROM subscriptions WHERE midtrans_order_id = $1 LIMIT 1),
             subscription_status = 'active',
             subscription_expires_at = $2
         WHERE id = (SELECT user_id FROM subscriptions WHERE midtrans_order_id = $1 LIMIT 1)`,
        [order_id, new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Midtrans webhook error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
