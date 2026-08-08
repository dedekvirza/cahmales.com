import { query } from '@/lib/db/client';

export type QuotaInfo = { allowed: boolean; remaining: number; tier: string };

export async function checkQuota(userId: string): Promise<QuotaInfo> {
  const rows = await query<{ tier?: string; quota_used?: number; quota_limit?: number }>(
    'SELECT tier, quota_used, quota_limit FROM profiles WHERE id = $1 LIMIT 1',
    [userId]
  );
  if (!rows[0]) return { allowed: false, remaining: 0, tier: 'free' };
  const tier = rows[0].tier || 'free';
  const used = rows[0].quota_used ?? 0;
  const limit = rows[0].quota_limit ?? (tier === 'free' ? 3 : 999999);
  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used),
    tier
  };
}

export async function incrementUserQuota(userId: string): Promise<void> {
  await query(
    `UPDATE profiles SET quota_used = quota_used + 1 WHERE id = $1`,
    [userId]
  );
}
