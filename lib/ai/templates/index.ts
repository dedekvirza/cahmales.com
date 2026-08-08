// Registry templates — load semua file JSON di folder ini (SERVER ONLY)
// Edge runtime routes tidak boleh pakai fs/path — pakai dynamic import di client, atau langsung hardcode slug.

// Static inline templates (avoid fs in edge runtime)
// Untuk produksi: ambil dari Supabase via createClient() di server actions
export const STATIC_TEMPLATES: Record<string, any> = {};

export function loadAllTemplates(): Record<string, any> {
  // Edge-safe: return empty jika dipanggil dari edge. Server routes pakai loadTemplate dari Supabase langsung.
  if (typeof window === 'undefined' && typeof process === 'undefined') return STATIC_TEMPLATES;
  if (Object.keys(STATIC_TEMPLATES).length > 0) return STATIC_TEMPLATES;
  // Lazy load di Node runtime
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs') as typeof import('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path') as typeof import('path');
    const dir = path.join(process.cwd(), 'lib', 'ai', 'templates');
    if (!fs.existsSync(dir)) return STATIC_TEMPLATES;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'modules-index.json');
    for (const f of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf-8');
        const data = JSON.parse(raw);
        if (data?.slug) STATIC_TEMPLATES[data.slug] = data;
      } catch {
        // skip invalid
      }
    }
  } catch {
    // edge runtime
  }
  return STATIC_TEMPLATES;
}

export function loadTemplate(slug: string): any | null {
  const all = loadAllTemplates();
  return all[slug] ?? null;
}

export const MODULES_INDEX = {
  modules: {
    surat_lamaran: { slug: 'surat-lamaran-kerja' },
    cv_ats: { slug: 'cv-ats' },
    cv_ats_optimizer: { slug: 'cv-ats-optimizer' },
    surat_keputusan: { slug: 'surat-keputusan-sk' },
    surat_keterangan: { slug: 'surat-keterangan' },
    surat_izin: { slug: 'surat-izin' },
    surat_perjanjian: { slug: 'surat-perjanjian' },
    surat_kuasa: { slug: 'surat-kuasa' },
    berita_acara: { slug: 'berita-acara' },
    surat_tugas: { slug: 'surat-tugas' }
  }
} as const;
