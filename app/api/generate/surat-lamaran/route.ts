// Generate Surat Lamaran Kerja (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { SURAT_LAMARAN_BODY } from '@/lib/ai/prompts/surat-lamaran';
import { render, listToHtml } from '@/lib/ai/templates/render';
import { loadTemplate } from '@/lib/ai/templates';
import { checkQuota, incrementUserQuota } from '@/lib/utils/quota';
import { htmlToText } from '@/lib/utils/cn';

export const runtime = 'nodejs';
export const maxDuration = 30;

const REQUIRED = ['nama_lengkap', 'posisi', 'nama_perusahaan', 'skill'];

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const input = await req.json();
    const missing = REQUIRED.filter((k) => !input[k]);
    if (missing.length) {
      return NextResponse.json({ error: 'Missing fields', fields: missing }, { status: 400 });
    }

    const quota = await checkQuota(userId);
    if (!quota.allowed) {
      return NextResponse.json({ error: 'Quota exceeded', remaining: quota.remaining }, { status: 429 });
    }

    const template = loadTemplate('surat-lamaran-kerja');
    if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 500 });

    const startTime = Date.now();
    const result = await chatJSON<{ body?: string }>({
      system: 'Kamu adalah penulis surat lamaran profesional Indonesia.',
      user: SURAT_LAMARAN_BODY(input),
      temperature: 0.7,
      maxTokens: 1000
    });

    const tanggalSurat = new Date().toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    const html = render(template.template_html, {
      ...input,
      tanggal_surat: tanggalSurat,
      ai_body: result.body || '',
      lampiran_list: listToHtml(input.lampiran)
    });

    const title = `Surat Lamaran - ${input.posisi} di ${input.nama_perusahaan}`;
    const doc = await queryOne<{ id: string }>(
      `INSERT INTO generated_documents
        (user_id, template_slug, title, content, content_html, form_data, ai_model, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [userId, 'surat-lamaran-kerja', title, htmlToText(html), html, JSON.stringify(input), 'deepseek-v4-flash', 'completed']
    );

    await incrementUserQuota(userId);

    return NextResponse.json({
      success: true,
      document: {
        id: doc?.id,
        html,
        title
      }
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Generation error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
