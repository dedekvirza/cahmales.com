// Admin: analytics overview
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/client';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  if (!req.headers.get('authorization')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [userRows, docRows, articleRows, logRows] = await Promise.all([
    query<{ count: string }>('SELECT COUNT(*) as count FROM profiles'),
    query<{ count: string }>('SELECT COUNT(*) as count FROM generated_documents'),
    query<{ count: string }>('SELECT COUNT(*) as count FROM seo_articles WHERE status = $1', ['published']),
    query<Record<string, unknown>>('SELECT * FROM content_engine_logs ORDER BY started_at DESC LIMIT 10')
  ]);

  return NextResponse.json({
    metrics: {
      total_users: parseInt(userRows[0]?.count ?? '0', 10),
      total_documents: parseInt(docRows[0]?.count ?? '0', 10),
      published_articles: parseInt(articleRows[0]?.count ?? '0', 10)
    },
    recent_logs: logRows || []
  });
}
