// Admin: keywords CRUD (list + add)
import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db/client';

export const runtime = 'nodejs';

function verifyAdmin(req: NextRequest) {
  const auth = req.headers.get('authorization');
  return Boolean(auth);
}

export async function GET(req: NextRequest) {
  if (!verifyAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const rows = await query<Record<string, unknown>>(
    'SELECT * FROM seo_keywords ORDER BY estimated_volume DESC LIMIT 500'
  );
  return NextResponse.json({ keywords: rows || [] });
}

export async function POST(req: NextRequest) {
  if (!verifyAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const row = await queryOne<Record<string, unknown>>(
    `INSERT INTO seo_keywords (keyword, slug, category, search_intent, estimated_volume, keyword_difficulty, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [body.keyword, body.slug, body.category, body.search_intent, body.estimated_volume, body.keyword_difficulty, body.status ?? 'queued']
  );
  if (!row) return NextResponse.json({ error: 'Insert failed' }, { status: 500 });
  return NextResponse.json({ keyword: row });
}

export async function DELETE(req: NextRequest) {
  if (!verifyAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await query('DELETE FROM seo_keywords WHERE id = $1', [id]);
  return NextResponse.json({ success: true });
}
