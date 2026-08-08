import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { midtrans } from '@/lib/midtrans/client';
import { PRICING } from '@/lib/config/pricing';

export const runtime = 'nodejs';

const VALID_PLANS = ['pro', 'business'] as const;
const VALID_PERIODS = ['monthly', 'yearly'] as const;
type Plan = typeof VALID_PLANS[number];
type Period = typeof VALID_PERIODS[number];

function getPrice(plan: Plan, period: Period): number {
  if (period === 'yearly') {
    return plan === 'pro' ? PRICING.pro.priceAnnual : PRICING.business.priceAnnual;
  }
  return plan === 'pro' ? PRICING.pro.price : PRICING.business.price;
}

function getExpiresAt(period: Period): Date {
  const d = new Date();
  if (period === 'yearly') {
    d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const userId = session?.id;
  const userEmail = (session?.user as any)?.email;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { plan?: string; billing_period?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { plan, billing_period } = body;

  if (!VALID_PLANS.includes(plan as Plan)) {
    return NextResponse.json({ error: 'Invalid plan. Must be "pro" or "business"' }, { status: 400 });
  }
  if (!VALID_PERIODS.includes(billing_period as Period)) {
    return NextResponse.json({ error: 'Invalid billing_period. Must be "monthly" or "yearly"' }, { status: 400 });
  }

  const selectedPlan = plan as Plan;
  const selectedPeriod = billing_period as Period;

  // Check existing active subscription
  const existing = await queryOne<{ id: string; status: string; tier: string }>(
    `SELECT id, status, tier FROM subscriptions
     WHERE user_id = $1 AND status IN ('pending', 'paid')
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  if (existing && existing.status === 'paid' && existing.tier === selectedPlan) {
    return NextResponse.json(
      { error: `You already have an active ${selectedPlan} subscription` },
      { status: 409 }
    );
  }

  const amount = getPrice(selectedPlan, selectedPeriod);
  const orderId = `sub_${userId}_${Date.now()}`;
  const expiresAt = getExpiresAt(selectedPeriod);
  const itemName = `${selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)} ${selectedPeriod === 'yearly' ? 'Yearly' : 'Monthly'}`;

  const snapUrl = midtrans.snapTokenUrl(orderId, amount);
  const notifUrl = process.env.MIDTRANS_NOTIFICATION_URL;

  const midtransPayload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: amount
    },
    item_details: [{ id: selectedPlan, name: itemName, price: amount, quantity: 1 }],
    customer_details: {
      email: userEmail ?? '',
      name: (session?.user as any)?.name ?? userEmail ?? 'Cahmales User'
    },
    ...(notifUrl ? { notification_url: notifUrl } : {})
  };

  let snapResponse: { token?: string; redirect_url?: string };
  try {
    const res = await fetch(snapUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(midtrans.serverKey + ':').toString('base64')}`
      },
      body: JSON.stringify(midtransPayload)
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Midtrans Snap error:', errText);
      return NextResponse.json({ error: 'Failed to create payment transaction' }, { status: 502 });
    }
    snapResponse = await res.json();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Midtrans fetch error:', msg);
    return NextResponse.json({ error: 'Payment service unavailable' }, { status: 503 });
  }

  if (!snapResponse.token || !snapResponse.redirect_url) {
    return NextResponse.json({ error: 'Invalid response from payment provider' }, { status: 502 });
  }

  await query(
    `INSERT INTO subscriptions
      (user_id, tier, midtrans_order_id, amount, status, snap_token, snap_url, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [userId, selectedPlan, orderId, amount, 'pending', snapResponse.token, snapResponse.redirect_url, expiresAt.toISOString()]
  );

  return NextResponse.json({
    success: true,
    order_id: orderId,
    snap_token: snapResponse.token,
    redirect_url: snapResponse.redirect_url
  });
}
