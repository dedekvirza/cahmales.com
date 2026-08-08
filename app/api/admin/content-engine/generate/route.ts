// Admin Content Engine (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { SEO_ARTICLE_GENERATOR, SEO_ARTICLE_QUALITY_CHECK } from '@/lib/ai/prompts/content-engine';
import { APP } from '@/lib/config';

export const runtime = 'nodejs';
export const maxDuration = 300;

function verifyCron(req: NextRequest) {
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${APP.cronSecret}`;
}

async function fetchSerpInsights(keyword: string): Promise<string> {
  return `Top 10 results for "${keyword}" are mostly generic articles. Opportunity: deeper content with concrete examples, FAQ schema, and internal links to Cahmales tools.`;
}

export async function POST(req: NextRequest) {
  if (!verifyCron(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') || String(APP.contentEngine.dailyLimit)), 20);
  const autoPublish = APP.contentEngine.autoPublish;

  const log = await queryOne<{ id: string }>(
    'INSERT INTO content_engine_logs (status) VALUES ($1) RETURNING id', ['running']
  );

  let generated = 0, published = 0, rejected = 0;
  const errors: string[] = [];

  try {
    const keywords = await query<Record<string, unknown>>(
      'SELECT * FROM seo_keywords WHERE status = $1 ORDER BY estimated_volume DESC LIMIT $2', ['queued', limit]
    );

    for (const keyword of keywords) {
      try {
        await query('UPDATE seo_keywords SET status = $1 WHERE id = $2', ['researching', keyword.id]);

        const serpInsights = await fetchSerpInsights(keyword.keyword as string);

        const relatedKw = await query<{ keyword: string }>(
          "SELECT keyword FROM seo_keywords WHERE keyword ILIKE $1 AND id != $2 LIMIT 10",
          [`%${String(keyword.keyword).split(' ')[0]}%`, keyword.id]
        );

        const articleRes = await chatJSON<{
          title?: string; meta_description?: string; slug?: string;
          content_html?: string; content_text?: string; word_count?: number;
          faq?: Array<{ question: string; answer: string }>;
          internal_links?: string[]; schema_howto?: unknown;
        }>({
          system: 'Kamu adalah SEO content writer expert Indonesia.',
          user: SEO_ARTICLE_GENERATOR({
            keyword: keyword.keyword as string,
            relatedKeywords: relatedKw.map((k) => k.keyword),
            serpInsights,
            category: (keyword.category as string) || 'general',
            toneOfVoice: 'Profesional & informatif'
          }),
          temperature: 0.7, maxTokens: 4000
        });

        const quality = await chatJSON<{ verdict?: string }>({
          system: 'Kamu adalah SEO quality reviewer.',
          user: SEO_ARTICLE_QUALITY_CHECK(articleRes),
          temperature: 0.2, maxTokens: 800
        });

        if (quality.verdict === 'reject') {
          rejected++;
          await query('UPDATE seo_keywords SET status = $1 WHERE id = $2', ['queued', keyword.id]);
          continue;
        }

        const articleStatus = autoPublish ? 'published' : 'review';
        const saved = await queryOne<{ id: string }>(
          `INSERT INTO seo_articles
            (keyword_id, slug, title, meta_description, content_html, content_text, word_count, faq_schema, howto_schema, internal_links, status, published_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
          [
            keyword.id, articleRes.slug || keyword.slug,
            articleRes.title || keyword.keyword, articleRes.meta_description || '',
            articleRes.content_html || '', articleRes.content_text || '',
            articleRes.word_count || 0,
            JSON.stringify(articleRes.faq || []),
            articleRes.schema_howto ? JSON.stringify(articleRes.schema_howto) : null,
            JSON.stringify(articleRes.internal_links || []),
            articleStatus,
            autoPublish ? new Date().toISOString() : null
          ]
        );

        generated++;
        if (autoPublish) published++;

        await query(
          'UPDATE seo_keywords SET status = $1, article_id = $2 WHERE id = $3',
          [autoPublish ? 'published' : 'writing', saved?.id, keyword.id]
        );

      } catch (err: unknown) {
        rejected++;
        errors.push(`${keyword.keyword}: ${err instanceof Error ? err.message : String(err)}`);
        await query('UPDATE seo_keywords SET status = $1 WHERE id = $2', ['queued', keyword.id]);
      }
    }

    await query(
      `UPDATE content_engine_logs SET finished_at=$1, status=$2, keywords_processed=$3, articles_generated=$4, articles_published=$5, articles_rejected=$6, details=$7 WHERE id=$8`,
      [new Date().toISOString(), 'success', keywords.length, generated, published, rejected, JSON.stringify({ errors }), log?.id]
    );

    return NextResponse.json({ success: true, stats: { generated, published, rejected, errors: errors.slice(0, 5) } });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    await query(
      'UPDATE content_engine_logs SET finished_at=$1, status=$2, error_message=$3 WHERE id=$4',
      [new Date().toISOString(), 'failed', msg, log?.id]
    );
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}