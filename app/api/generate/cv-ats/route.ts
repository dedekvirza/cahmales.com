// Generate CV ATS Optimizer (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { CV_ATS_OPTIMIZE, CV_ATS_ANALYZE, CV_ATS_REWRITE } from '@/lib/ai/prompts/cv-ats';
import { checkQuota, incrementUserQuota } from '@/lib/utils/quota';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    let { cv_text, job_description, target_position, full_input } = body;

    if (!cv_text) {
      const { job_description: _jd, target_position: _tp, template_slug: _ts, ...rest } = body;
      cv_text = JSON.stringify(rest, null, 2);
    }

    if (!cv_text || !job_description) {
      return NextResponse.json({ error: 'Missing cv_text or job_description' }, { status: 400 });
    }

    const quota = await checkQuota(userId);
    if (!quota.allowed) {
      return NextResponse.json({ error: 'Quota exceeded', remaining: quota.remaining }, { status: 429 });
    }

    const startTime = Date.now();

    // Step 1: keyword extraction
    await chatJSON({
      system: 'Ekstrak keyword penting dari JD.',
      user: CV_ATS_ANALYZE(job_description)
    });

    // Step 2: optimize
    const optimizeRes = await chatJSON<{
      ats_score?: number;
      category_scores?: Record<string, number>;
      matched_keywords?: string[];
      missing_keywords?: string[];
      suggestions?: Array<{ priority: string; text: string }>;
      optimized_cv?: string;
      optimized_cv_html?: string;
    }>({
      system: 'Kamu adalah ATS optimizer expert Indonesia.',
      user: CV_ATS_OPTIMIZE(cv_text, job_description),
      temperature: 0.5,
      maxTokens: 2500
    });

    // Step 3: rewrite HTML version
    let htmlVersion = optimizeRes.optimized_cv_html;
    if (!htmlVersion && full_input) {
      const rewritten = await chatJSON<{ cv_html?: string }>({
        system: 'Kamu adalah penulis CV profesional.',
        user: CV_ATS_REWRITE(full_input),
        temperature: 0.4,
        maxTokens: 1500
      });
      htmlVersion = rewritten.cv_html;
    }

    const analysis = await queryOne<{ id: string }>(
      `INSERT INTO cv_analyses
        (user_id, target_position, job_description, cv_text, ats_score, category_scores, matched_keywords, missing_keywords, suggestions, optimized_cv_html)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        userId,
        target_position ?? null,
        job_description,
        cv_text,
        optimizeRes.ats_score ?? null,
        JSON.stringify(optimizeRes.category_scores ?? null),
        optimizeRes.matched_keywords ?? [],
        optimizeRes.missing_keywords ?? [],
        JSON.stringify(optimizeRes.suggestions ?? []),
        htmlVersion ?? null
      ]
    );

    await incrementUserQuota(userId);

    return NextResponse.json({
      success: true,
      analysis: {
        id: analysis?.id,
        ats_score: optimizeRes.ats_score,
        category_scores: optimizeRes.category_scores,
        matched_keywords: optimizeRes.matched_keywords,
        missing_keywords: optimizeRes.missing_keywords,
        suggestions: optimizeRes.suggestions,
        optimized_cv_html: htmlVersion,
        optimized_cv_text: optimizeRes.optimized_cv
      },
      generation_time_ms: Date.now() - startTime
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('CV ATS error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
