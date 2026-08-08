// Generate CV ATS Optimizer with scoring (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { checkQuota, incrementUserQuota } from '@/lib/utils/quota';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ATSAnalysisResult {
  ats_score: number;
  category_scores: Record<string, number>;
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: Array<{ priority: string; text: string }>;
  optimized_cv_text: string;
  optimized_cv_html: string;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.json();
    const {
      full_name, email, phone, location, linkedin, portfolio,
      summary, experience, education, skills, certifications,
      target_position, job_description
    } = formData;

    if (!full_name || !email || !phone || !target_position || !job_description) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const quota = await checkQuota(userId);
    if (!quota.allowed) {
      return NextResponse.json({ error: 'Quota exceeded', remaining: quota.remaining }, { status: 429 });
    }

    const startTime = Date.now();

    const cvText = buildCVText({ full_name, email, phone, location, linkedin, portfolio, summary, experience, education, skills, certifications });

    const analysisPrompt = `
Analisis CV berikut untuk posisi "${target_position}" terhadap job description.

CV:
${cvText}

---
JOB DESCRIPTION:
${job_description}

---
TASK: Berikan analisis ATS comprehensive dalam JSON:
{
  "ats_score": <0-100>,
  "category_scores": {
    "keyword_match": <0-40>,
    "format_readability": <0-20>,
    "length_relevance": <0-20>,
    "contact_info": <0-20>
  },
  "matched_keywords": [<list of matching keywords from JD>],
  "missing_keywords": [<critical keywords from JD not in CV>],
  "suggestions": [{"priority": "high|medium|low", "text": "<actionable improvement>"}],
  "optimized_cv_text": "<rewritten CV with ATS optimization>"
}
`;

    const analysis = await chatJSON<ATSAnalysisResult>({
      system: 'Kamu adalah ATS scoring expert Indonesia. Hitung skor akurat 0-100 berdasarkan keyword match, format, dan struktur.',
      user: analysisPrompt,
      temperature: 0.4,
      maxTokens: 2500
    });

    const htmlPrompt = `Ubah CV berikut menjadi HTML clean ATS-friendly:
${analysis.optimized_cv_text}
Return JSON: { "cv_html": "<html clean structure>" }`;

    const htmlRes = await chatJSON<{ cv_html: string }>({
      system: 'Kamu adalah HTML CV formatter.',
      user: htmlPrompt,
      temperature: 0.3,
      maxTokens: 1500
    });

    const doc = await queryOne<{ id: string }>(
      `INSERT INTO generated_documents
        (user_id, document_type, title, template_slug, form_data, output, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        userId,
        'cv_ats_optimizer',
        `CV Optimizer - ${target_position}`,
        'cv-ats-optimizer',
        JSON.stringify(formData),
        JSON.stringify({
          ats_score: analysis.ats_score,
          category_scores: analysis.category_scores,
          matched_keywords: analysis.matched_keywords,
          missing_keywords: analysis.missing_keywords,
          suggestions: analysis.suggestions,
          optimized_cv_text: analysis.optimized_cv_text,
          optimized_cv_html: htmlRes.cv_html
        }),
        JSON.stringify({ target_position, generation_time_ms: Date.now() - startTime })
      ]
    );

    await incrementUserQuota(userId);

    return NextResponse.json({
      success: true,
      document_id: doc?.id,
      ats_score: analysis.ats_score,
      category_scores: analysis.category_scores,
      matched_keywords: analysis.matched_keywords,
      missing_keywords: analysis.missing_keywords,
      suggestions: analysis.suggestions,
      optimized_cv_html: htmlRes.cv_html,
      optimized_cv_text: analysis.optimized_cv_text,
      generation_time_ms: Date.now() - startTime
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('CV Optimizer error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

function buildCVText(data: any): string {
  const expText = (data.experience || [])
    .map((e: any) => `${e.position} at ${e.company} (${e.start_date} - ${e.end_date})\n${e.description}`)
    .join('\n\n');

  const eduText = (data.education || [])
    .map((e: any) => `${e.degree} in ${e.major} from ${e.institution} (${e.year})`)
    .join('\n');

  const certText = (data.certifications || [])
    .map((c: any) => `${c.name} - ${c.issuer} (${c.year})`)
    .join('\n');

  return `
${data.full_name}
${data.email} | ${data.phone} | ${data.location}
${data.linkedin ? `LinkedIn: ${data.linkedin}` : ''}
${data.portfolio ? `Portfolio: ${data.portfolio}` : ''}

PROFESSIONAL SUMMARY
${data.summary || 'N/A'}

EXPERIENCE
${expText || 'N/A'}

EDUCATION
${eduText || 'N/A'}

SKILLS
${(data.skills || []).join(', ')}

CERTIFICATIONS
${certText || 'N/A'}
`;
}
