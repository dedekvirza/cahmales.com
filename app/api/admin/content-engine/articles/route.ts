// Admin Content Engine: list seo_articles
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db/client';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const page = parseInt(req.nextUrl.searchParams.get('page') || '1');
  const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') || '10'), 50);
  const offset = (page - 1) * limit;

  const [articles, countRows] = await Promise.all([
    query<Record<string, unknown>>(
      `SELECT sa.id, sa.title, sa.slug, sa.word_count, sa.status, sa.created_at,
              row_to_json(sk.*) as keyword
       FROM seo_articles sa
       LEFT JOIN seo_keywords sk ON sa.keyword_id = sk.id
       ORDER BY sa.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
    query<{ count: string }>('SELECT COUNT(*) as count FROM seo_articles')
  ]);

  const total = parseInt(countRows[0]?.count ?? '0', 10);
  return NextResponse.json({
    articles: articles || [],
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
}
