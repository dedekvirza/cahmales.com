// Generic handler untuk 7 modul surat resmi (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { DOKUMEN_RESMI_BODY, DOKUMEN_RESMI_LABEL } from '@/lib/ai/prompts/dokumen-resmi';
import { loadTemplate } from '@/lib/ai/templates';
import { render } from '@/lib/ai/templates/render';
import { checkQuota, incrementUserQuota } from '@/lib/utils/quota';
import { htmlToText } from '@/lib/utils/cn';

export const runtime = 'nodejs';
export const maxDuration = 30;

type DokumenType = keyof typeof DOKUMEN_RESMI_LABEL;

const SLUG_TO_CATEGORY: Record<string, DokumenType> = {
  'sk-rt': 'surat_keputusan',
  'sk-rw': 'surat_keputusan',
  'sk-yayasan': 'surat_keputusan',
  'keterangan-kerja': 'surat_keterangan',
  'keterangan-aktif-kuliah': 'surat_keterangan',
  'keterangan-domisili': 'surat_keterangan',
  'izin-tidak-masuk-kerja': 'surat_izin',
  'izin-cuti': 'surat_izin',
  'perjanjian-sewa-menyewa': 'surat_perjanjian',
  'kuasa-khusus': 'surat_kuasa',
  'ba-serah-terima': 'berita_acara',
  'tugas-dinas': 'surat_tugas'
};

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const templateSlug: string = body.template_slug || 'sk-rt';

    // Look up template dari file atau DB
    let template = loadTemplate(templateSlug);
    if (!template) {
      const row = await queryOne<Record<string, unknown>>(
        'SELECT * FROM document_templates WHERE slug = $1 LIMIT 1',
        [templateSlug]
      );
      template = row as any;
    }
    if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

    const category = (SLUG_TO_CATEGORY[templateSlug] || template.category) as DokumenType;
    if (!DOKUMEN_RESMI_LABEL[category]) {
      return NextResponse.json({ error: 'Unknown document category' }, { status: 400 });
    }

    const quota = await checkQuota(userId);
    if (!quota.allowed) {
      return NextResponse.json({ error: 'Quota exceeded', remaining: quota.remaining }, { status: 429 });
    }

    const startTime = Date.now();

    const prompt = DOKUMEN_RESMI_BODY(category, body);
    const result = await chatJSON<{ body?: string }>({
      system: `Kamu adalah penulis ${DOKUMEN_RESMI_LABEL[category]} profesional Indonesia.`,
      user: prompt,
      temperature: 0.3,
      maxTokens: 1500
    });

    const html = render(template.template_html as string, {
      ...body,
      tanggal_surat: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      ai_body: result.body || ''
    });

    const title = body.perihal || body.tentang || (template.name as string);
    const doc = await queryOne<{ id: string }>(
      `INSERT INTO generated_documents
        (user_id, template_id, category, title, input_data, output_html, output_text, ai_model, generation_time_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        userId,
        (template as any).id || null,
        category,
        title,
        JSON.stringify(body),
        html,
        htmlToText(html),
        'deepseek-v4-flash',
        Date.now() - startTime
      ]
    );

    await incrementUserQuota(userId);

    return NextResponse.json({
      success: true,
      document: { id: doc?.id, html, title }
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Generation error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
