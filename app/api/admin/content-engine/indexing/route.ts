// Submit published articles to Google Indexing API (cron recursive)
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/client';
import { googleIndexing } from '@/lib/seo/indexing';
import { APP } from '@/lib/config';

export const runtime = 'nodejs';
export const maxDuration = 60;

function verifyCron(req: NextRequest) {
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${APP.cronSecret}`;
}

export async function POST(req: NextRequest) {
  if (!verifyCron(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const articles = await query<{ slug: string; updated_at: string }>(
    'SELECT slug, updated_at FROM seo_articles WHERE status = $1 ORDER BY updated_at DESC LIMIT 50',
    ['published']
  );

  const baseUrl = APP.url;
  let submitted = 0, errors = 0;

  for (const a of articles) {
    const url = `${baseUrl}/blog/${a.slug}`;
    const res = await googleIndexing({ url, type: 'URL_UPDATED' });
    if (res.success) submitted++;
    else errors++;
    await query(
      'INSERT INTO sitemap_submissions (url, status, response_data) VALUES ($1, $2, $3)',
      [url, res.success ? 'submitted' : 'error', { error: res.error ?? null }]
    );
  }

  return NextResponse.json({ success: true, submitted, errors });
}
