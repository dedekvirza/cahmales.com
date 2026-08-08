import { notFound } from 'next/navigation';
import { GeneratorForm } from '@/components/GeneratorForm';
import { loadTemplateSchema } from '@/lib/templates';
import { JsonLd } from '@/components/JsonLd';
import { faqSchema, webAppSchema, breadcrumbSchema } from '@/lib/seo/schema';
import { APP } from '@/lib/config';

type Params = { slug: string };

const ENDPOINT_MAP: Record<string, { endpoint: string; category: string; faqs: Array<{ question: string; answer: string }> }> = {
  'surat-lamaran-kerja': {
    endpoint: '/api/generate/surat-lamaran',
    category: 'surat_lamaran',
    faqs: [
      { question: 'Apakah surat lamaran ini ATS-friendly?', answer: 'Format yang dihasilkan clean dan parseable, cocok untuk HR yang filtering via ATS.' },
      { question: 'Bisa custom logo perusahaan?', answer: 'Untuk plan Pro/Business, bisa upload custom logo.' },
      { question: 'Berapa lama proses generate?', answer: '30 detik rata-rata.' }
    ]
  },
  'cv-ats': {
    endpoint: '/api/generate/cv-ats',
    category: 'cv_ats',
    faqs: [
      { question: 'Bagaimana skor ATS dihitung?', answer: 'Skor 0-100 dari 4 aspek: keyword match (40 poin), format (20), length (20), contact (20).' },
      { question: 'Apakah perlu upload CV dulu?', answer: 'Anda tinggal paste CV lama + job description, kami yang analisis dan rewrite.' }
    ]
  },
  'surat-keputusan-sk': {
    endpoint: '/api/generate/surat-keputusan',
    category: 'surat_keputusan',
    faqs: [
      { question: 'Format apa saja yang didukung?', answer: 'SK RT, RW, Panitia Acara, Organisasi, Yayasan, Dosen, Koperasi, UMKM, dll.' },
      { question: 'Apakah pakai bahasa baku?', answer: 'Ya, 100% bahasa Indonesia baku dan formal sesuai EYD.' }
    ]
  },
  'surat-keterangan': {
    endpoint: '/api/generate/surat-keterangan',
    category: 'surat_keterangan',
    faqs: [
      { question: 'Jenis keterangan apa saja?', answer: 'Kerja, aktif kuliah, domisili, belum menikah, penghasilan ortu, catatan kepolisian, sehat, usaha, pindah, kelahiran.' }
    ]
  },
  'surat-izin': {
    endpoint: '/api/generate/surat-izin',
    category: 'surat_izin',
    faqs: [
      { question: 'Untuk apa saja?', answer: 'Tidak masuk kerja, cuti, acara keluarga, tempat usaha, penelitian, kunjungan, magang.' }
    ]
  },
  'surat-perjanjian': {
    endpoint: '/api/generate/surat-perjanjian',
    category: 'surat_perjanjian',
    faqs: [
      { question: 'Apakah sah secara hukum?', answer: 'Format mengikuti standar Indonesia. Untuk dokumen legalitas penuh, konsultasikan dengan notaris.' }
    ]
  },
  'surat-kuasa': {
    endpoint: '/api/generate/surat-kuasa',
    category: 'surat_kuasa',
    faqs: [
      { question: 'Perlu materai?', answer: 'Untuk dokumen sah, gunakan materai Rp 10.000 sesuai regulasi.' }
    ]
  },
  'berita-acara': {
    endpoint: '/api/generate/berita-acara',
    category: 'berita_acara',
    faqs: []
  },
  'surat-tugas': {
    endpoint: '/api/generate/surat-tugas',
    category: 'surat_tugas',
    faqs: []
  }
};

export function generateStaticParams() {
  return Object.keys(ENDPOINT_MAP).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const tpl = loadTemplateSchema(slug);
  if (!tpl) return { title: 'Tidak Ditemukan' };
  return {
    title: tpl.seo_title ?? `${tpl.name} — Cahmales`,
    description: tpl.seo_description ?? tpl.description,
    keywords: tpl.seo_keywords
  };
}

export default async function GeneratorPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const tpl = loadTemplateSchema(slug);
  if (!tpl) notFound();
  const cfg = ENDPOINT_MAP[slug];
  if (!cfg) notFound();

  const baseUrl = APP.url;

  return (
    <>
      <JsonLd data={webAppSchema({ name: tpl.name, description: tpl.description, url: `${baseUrl}/generator/${slug}` })} />
      <JsonLd data={breadcrumbSchema([
        { name: 'Home', url: baseUrl },
        { name: 'Generator', url: `${baseUrl}/generator/surat-lamaran-kerja` },
        { name: tpl.name, url: `${baseUrl}/generator/${slug}` }
      ])} />
      {cfg.faqs.length > 0 && <JsonLd data={faqSchema(cfg.faqs)} />}

      <section className="bg-muted/30 border-b border-border py-10">
        <div className="container max-w-5xl">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
            <a href="/" className="hover:text-foreground transition-colors">Home</a>
            <span>/</span>
            <a href="/generator/surat-lamaran-kerja" className="hover:text-foreground transition-colors">Generator</a>
            <span>/</span>
            <span className="text-foreground font-medium">{tpl.name}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">{tpl.name}</h1>
          <p className="text-muted-foreground text-base max-w-2xl">{tpl.description}</p>
        </div>
      </section>

      <GeneratorForm
        endpoint={cfg.endpoint}
        templateSlug={slug}
        fields={tpl.fields as Parameters<typeof GeneratorForm>[0]['fields']}
        title={tpl.name}
      />

      {cfg.faqs.length > 0 && (
        <section className="section bg-muted/30">
          <div className="container max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight mb-6">Pertanyaan Umum</h2>
            <div className="space-y-3">
              {cfg.faqs.map((f, i) => (
                <details key={i} className="card group">
                  <summary className="flex items-center justify-between cursor-pointer p-4 font-medium list-none">
                    {f.question}
                    <svg className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </summary>
                  <div className="px-4 pb-4 text-sm text-muted-foreground">{f.answer}</div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}