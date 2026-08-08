import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, PenLine } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Blog — Tips Surat Lamaran, CV ATS & Dokumen Resmi',
  description: 'Panduan lengkap membuat surat lamaran, CV ATS, dan dokumen resmi. Ditulis oleh praktisi HR dan administrasi Indonesia.',
};

const BLOG_TOPICS = [
  { emoji: '📝', title: 'Surat Lamaran Kerja', desc: 'Tips menulis surat lamaran yang menarik dan lolos seleksi.' },
  { emoji: '🎯', title: 'CV ATS Optimizer', desc: 'Cara membuat CV yang lolos sistem ATS perusahaan besar.' },
  { emoji: '📋', title: 'Dokumen Resmi', desc: 'Panduan format surat resmi sesuai standar administrasi Indonesia.' },
];

export default function BlogIndexPage() {
  return (
    <div className="section">
      <div className="container max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-4 py-1.5 mb-6">
            <PenLine className="w-4 h-4 text-brand-600" />
            <span className="text-sm font-medium text-brand-700">Blog Cahmales</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Tips & Panduan Dokumen Resmi
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Panduan lengkap membuat surat lamaran, CV ATS, dan dokumen resmi. Ditulis oleh praktisi HR dan administrasi Indonesia.
          </p>
        </div>

        {/* Topics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {BLOG_TOPICS.map((t) => (
            <div key={t.title} className="card p-6 text-center">
              <span className="text-3xl mb-3 block">{t.emoji}</span>
              <h3 className="font-semibold mb-2">{t.title}</h3>
              <p className="text-sm text-muted-foreground">{t.desc}</p>
            </div>
          ))}
        </div>

        {/* Coming soon */}
        <div className="card p-8 md:p-12 text-center border-brand-200 bg-brand-50/40">
          <span className="text-4xl mb-4 block">✍️</span>
          <h2 className="text-xl font-semibold mb-2">Artikel Segera Hadir</h2>
          <p className="text-muted-foreground mb-6">
            Artikel baru dipublikasi rutin oleh tim konten kami. Kembali lagi besok untuk panduan terbaru.
          </p>
          <Link href="/auth/signup" className="btn-primary inline-flex">
            Daftar Gratis — Generate Dokumen
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-sm text-brand-600 hover:text-brand-700 font-medium transition-colors">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
