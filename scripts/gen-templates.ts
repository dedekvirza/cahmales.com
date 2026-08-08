// Generate JSON templates untuk semua slug di modules-index.json
// kecuali yang sudah punya file (surat-lamaran.json, cv-ats.json, sk-rt.json)

import * as fs from 'fs';
import * as path from 'path';

const INDEX = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'lib', 'ai', 'templates', 'modules-index.json'), 'utf-8'));
const TEMPLATES_DIR = path.join(process.cwd(), 'lib', 'ai', 'templates');

const LABELS: Record<string, string> = {
  surat_keputusan: 'SURAT KEPUTUSAN',
  surat_keterangan: 'SURAT KETERANGAN',
  surat_izin: 'SURAT IZIN',
  surat_perjanjian: 'SURAT PERJANJIAN',
  surat_kuasa: 'SURAT KUASA',
  berita_acara: 'BERITA ACARA',
  surat_tugas: 'SURAT TUGAS'
};

const SKIP_SLUGS = new Set(['surat-lamaran-kerja', 'cv-ats', 'sk-rt']);

function makeTemplate(category: string, slug: string, name: string, fields?: string[]) {
  const defaultFields = fields && fields.length > 0
    ? fields.map((f) => ({ key: f, label: f.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), type: 'text', required: true }))
    : [
        { key: 'nomor_surat', label: 'Nomor Surat', type: 'text', required: true },
        { key: 'tanggal', label: 'Tanggal', type: 'date', required: true },
        { key: 'perihal', label: 'Perihal', type: 'text', required: true },
        { key: 'nama_penandatangan', label: 'Nama Penandatangan', type: 'text', required: true },
        { key: 'jabatan', label: 'Jabatan', type: 'text', required: true }
      ];

  const label = LABELS[category] || category.toUpperCase();

  return {
    category,
    slug,
    name,
    description: `Generator ${label} otomatis dengan AI. Bahasa Indonesia baku, format siap pakai.`,
    fields: defaultFields,
    template_html: `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5;"><h1 style="text-align: center; text-decoration: underline;">${label}</h1><p style="text-align: center;">Nomor: {{nomor_surat}}</p>{{ai_body}}<p style="text-align: right; margin-top: 36px;">{{tanggal}}<br/>{{jabatan}}<br/><br/><br/><strong>{{nama_penandatangan}}</strong></p></div>`,
    ai_prompt_template: `${category}.body`,
    seo_title: `Buat ${label} Online - Format Resmi`,
    seo_description: `Generator ${label} otomatis. Format resmi bahasa Indonesia baku.`,
    seo_keywords: [slug, `contoh ${slug}`, `format ${slug}`]
  };
}

let created = 0;
for (const [category, mod] of Object.entries(INDEX.modules) as [string, { templates: any[] }][]) {
  for (const t of mod.templates) {
    const slug = typeof t === 'string' ? t : t.slug;
    const name = typeof t === 'string' ? slug : t.name;
    const fields = typeof t === 'string' ? undefined : t.fields;
    if (SKIP_SLUGS.has(slug)) continue;
    const filePath = path.join(TEMPLATES_DIR, `${slug}.json`);
    if (fs.existsSync(filePath)) continue;
    const tpl = makeTemplate(category, slug, name, fields);
    fs.writeFileSync(filePath, JSON.stringify(tpl, null, 2));
    created++;
    console.log(`OK ${slug}.json`);
  }
}
console.log(`\n${created} templates generated.`);