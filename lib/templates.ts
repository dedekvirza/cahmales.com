// Server-side helper untuk ambil schema dari template JSON
// Lazy load fs/path untuk avoid webpack static analysis issues

export type TemplateSchema = {
  category: string;
  slug: string;
  name: string;
  description: string;
  fields: Array<{
    key: string;
    label: string;
    type: string;
    required?: boolean;
    options?: string[];
    default?: string | string[];
    placeholder?: string;
  }>;
  template_html: string;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string[];
};

function getTemplatesDir(): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path') as typeof import('path');
  return path.join(process.cwd(), 'lib', 'ai', 'templates');
}

// Alias mapping: URL slug → first template slug in that category
const CATEGORY_ALIAS: Record<string, string> = {
  'surat-lamaran-kerja': 'surat-lamaran-kerja', // exact
  'cv-ats': 'cv-ats', // exact
  'surat-keputusan-sk': 'sk-rt', // default to SK RT
  'surat-keterangan': 'keterangan-kerja', // default to Keterangan Kerja
  'surat-izin': 'izin-cuti', // default to Izin Cuti
  'surat-perjanjian': 'perjanjian-sewa-menyewa', // default
  'surat-kuasa': 'kuasa-khusus', // default
  'berita-acara': 'ba-serah-terima', // default
  'surat-tugas': 'tugas-dinas' // default
};

export function loadTemplateSchema(slug: string): TemplateSchema | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs') as typeof import('fs');
    const path = require('path') as typeof import('path');
    const dir = getTemplatesDir();
    if (!fs.existsSync(dir)) return null;
    const files = fs.readdirSync(dir).filter((f: string) => f.endsWith('.json') && f !== 'modules-index.json');
    // Load all into memory (small, ~46 files)
    const all: TemplateSchema[] = [];
    for (const f of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf-8');
        all.push(JSON.parse(raw) as TemplateSchema);
      } catch { /* skip */ }
    }
    // 1) Exact slug match
    const exact = all.find((t) => t?.slug === slug);
    if (exact) return exact;
    // 2) Category-prefix match (e.g. "surat-keputusan" → first with category="surat_keputusan")
    const parts = slug.split('-');
    const catKey = parts.slice(0, 2).join('_').replace(/_sk$/, ''); // surat-keputusan → surat_keputusan
    const catMatch = all.find((t) => t?.category === catKey);
    if (catMatch) return catMatch;
    // 3) Alias fallback
    const aliased = CATEGORY_ALIAS[slug];
    if (aliased) return all.find((t) => t?.slug === aliased) ?? null;
    return null;
  } catch {
    return null;
  }
}

export function listAllTemplateSlugs(): string[] {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs') as typeof import('fs');
    const dir = getTemplatesDir();
    if (!fs.existsSync(dir)) return [];
    const files = fs.readdirSync(dir).filter((f: string) => f.endsWith('.json') && f !== 'modules-index.json');
    const slugs: string[] = [];
    for (const f of files) {
      try {
        const raw = fs.readFileSync(`${dir}/${f}`, 'utf-8');
        const data = JSON.parse(raw) as TemplateSchema;
        if (data?.slug) slugs.push(data.slug);
      } catch {
        // skip
      }
    }
    return slugs;
  } catch {
    return [];
  }
}