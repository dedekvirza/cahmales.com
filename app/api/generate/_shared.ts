import { auth } from '@/lib/auth/config';
import { getSession } from '@/lib/auth/session';
import { query, queryOne } from '@/lib/db/client';
import { chatJSON } from '@/lib/ai/openai';
import { DOKUMEN_RESMI_BODY, DOKUMEN_RESMI_LABEL, type DokumenResmiType } from '@/lib/ai/prompts/dokumen-resmi';
import { loadTemplate } from '@/lib/ai/templates';
import { render } from '@/lib/ai/templates/render';
import { checkQuota, incrementUserQuota } from '@/lib/utils/quota';
import { htmlToText } from '@/lib/utils/cn';
import { NextResponse } from 'next/server';

export type HandlerBody = {
  template_slug: string;
  [k: string]: unknown;
};

const SLUG_TO_CATEGORY: Record<string, DokumenResmiType> = {
  'surat-keputusan': 'surat_keputusan',
  'sk-rt': 'surat_keputusan', 'sk-rw': 'surat_keputusan', 'sk-yayasan': 'surat_keputusan',
  'sk-bendahara': 'surat_keputusan', 'sk-dosen': 'surat_keputusan', 'sk-koperasi': 'surat_keputusan',
  'sk-umkm': 'surat_keputusan', 'sk-berhenti': 'surat_keputusan', 'sk-mutasi': 'surat_keputusan',
  'surat-keterangan': 'surat_keterangan',
  'keterangan-kerja': 'surat_keterangan', 'keterangan-aktif-kuliah': 'surat_keterangan',
  'keterangan-domisili': 'surat_keterangan', 'keterangan-belum-menikah': 'surat_keterangan',
  'keterangan-penghasilan-orang-tua': 'surat_keterangan', 'keterangan-catatan-kriminal': 'surat_keterangan',
  'keterangan-sehat': 'surat_keterangan', 'keterangan-usaha': 'surat_keterangan',
  'keterangan-pindah': 'surat_keterangan', 'keterangan-kelahiran': 'surat_keterangan',
  'surat-izin': 'surat_izin',
  'izin-tidak-masuk-kerja': 'surat_izin', 'izin-cuti': 'surat_izin',
  'izin-acara-keluarga': 'surat_izin', 'izin-usaha': 'surat_izin',
  'izin-penelitian': 'surat_izin', 'izin-kunjungan': 'surat_izin', 'izin-magang': 'surat_izin',
  'perjanjian-kontrak-kerja': 'surat_perjanjian', 'perjanjian-sewa-menyewa': 'surat_perjanjian',
  'perjanjian-utang-piutang': 'surat_perjanjian', 'perjanjian-jual-beli': 'surat_perjanjian',
  'perjanjian-kerjasama': 'surat_perjanjian', 'perjanjian-mou': 'surat_perjanjian',
  'kuasa-khusus': 'surat_kuasa', 'kuasa-umum': 'surat_kuasa', 'kuasa-perbankan': 'surat_kuasa',
  'kuasa-pengacara': 'surat_kuasa', 'kuasa-pengambilan-dokumen': 'surat_kuasa',
  'ba-serah-terima': 'berita_acara', 'ba-rapat': 'berita_acara', 'ba-kejadian': 'berita_acara',
  'ba-pelanggaran': 'berita_acara', 'ba-stock-opname': 'berita_acara', 'ba-pemusnahan': 'berita_acara',
  'tugas-dinas': 'surat_tugas', 'tugas-perjalanan-dinas': 'surat_tugas', 'tugas-penelitian': 'surat_tugas',
  'tugas-pengawasan': 'surat_tugas', 'tugas-pelatihan': 'surat_tugas'
};

export async function generateDokumenResmi(req: Request, input: HandlerBody) {
  const session = await getSession();
  const userId = session?.id;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const templateSlug = input.template_slug;
  const template = loadTemplate(templateSlug);
  if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

  const category = (SLUG_TO_CATEGORY[templateSlug] || (template.category as DokumenResmiType));
  if (!DOKUMEN_RESMI_LABEL[category]) {
    return NextResponse.json({ error: 'Unknown document category' }, { status: 400 });
  }

  const quota = await checkQuota(userId);
  if (!quota.allowed) {
    return NextResponse.json({ error: 'Quota exceeded', remaining: quota.remaining }, { status: 429 });
  }

  const startTime = Date.now();
  const prompt = DOKUMEN_RESMI_BODY(category, input);
  const result = await chatJSON<{ body?: string }>({
    system: `Kamu adalah penulis ${DOKUMEN_RESMI_LABEL[category]} profesional Indonesia.`,
    user: prompt,
    temperature: 0.3,
    maxTokens: 1500
  });

  const html = render(template.template_html, {
    ...input,
    tanggal_surat: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    ai_body: result.body || ''
  });

  const title = (input.tentang as string) || (input.perihal as string) || template.name;
  const doc = await queryOne<{ id: string }>(
    `INSERT INTO generated_documents
      (user_id, template_slug, title, content, content_html, form_data, ai_model, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed')
     RETURNING id`,
    [userId, templateSlug, title, htmlToText(html), html, JSON.stringify(input), 'deepseek-v4-flash']
  );

  if (!doc) console.error('Save error: insert returned no row');
  await incrementUserQuota(userId);

  return NextResponse.json({
    success: true,
    document: {
      id: doc?.id,
      html,
      title
    }
  });
}
