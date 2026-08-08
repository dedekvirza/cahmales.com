import { auth } from '@/lib/auth/config';
import { query } from '@/lib/db/client';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { FileText, Zap, Crown, Clock, ArrowRight, Plus } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard — Cahmales',
  description: 'Kelola dokumen dan riwayat generate kamu di Cahmales.',
};

const TEMPLATE_LABELS: Record<string, string> = {
  'surat-lamaran-kerja': 'Surat Lamaran Kerja',
  'cv-ats': 'CV ATS Optimizer',
  'surat-keputusan-sk': 'Surat Keputusan',
  'surat-keterangan': 'Surat Keterangan',
  'surat-izin': 'Surat Izin',
  'surat-perjanjian': 'Surat Perjanjian',
  'surat-kuasa': 'Surat Kuasa',
  'berita-acara': 'Berita Acara',
  'surat-tugas': 'Surat Tugas',
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/signin');
  const userId = session.user.id;

  const docs = await query<{
    id: string;
    title: string;
    template_slug: string;
    created_at: string;
  }>(
    'SELECT id, title, template_slug, created_at FROM public.generated_documents WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
    [userId]
  );

  const profiles = await query<{
    tier: string;
    quota_used: number;
    quota_limit: number;
  }>('SELECT tier, quota_used, quota_limit FROM public.profiles WHERE id = $1 LIMIT 1', [userId]);

  const profile = profiles[0] || { tier: 'free', quota_used: 0, quota_limit: 3 };
  const quotaPercent = Math.round((profile.quota_used / profile.quota_limit) * 100);
  const isPro = profile.tier !== 'free';

  return (
    <div className="section">
      <div className="container max-w-5xl">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Kelola dokumen dan riwayat generate kamu</p>
          </div>
          <Link href="/generator/surat-lamaran-kerja" className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            Generate Baru
          </Link>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {/* Paket */}
          <div className="card p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${isPro ? 'bg-yellow-50' : 'bg-brand-50'}`}>
              {isPro
                ? <Crown className="w-5 h-5 text-yellow-500" />
                : <Zap className="w-5 h-5 text-brand-500" />
              }
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Paket</p>
              <p className="font-semibold capitalize">{isPro ? 'Pro' : 'Gratis'}</p>
            </div>
          </div>

          {/* Quota */}
          <div className="card p-5 sm:col-span-2">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Generate Bulan Ini</p>
              <span className="text-sm font-semibold">{profile.quota_used}/{profile.quota_limit}</span>
            </div>
            <div className="progress-bar mb-2">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(quotaPercent, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {profile.quota_limit - profile.quota_used} generate tersisa
              </p>
              {!isPro && (
                <Link href="/harga" className="text-xs text-brand-600 font-medium hover:text-brand-700 transition-colors">
                  Upgrade Pro →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Upgrade banner kalau free dan hampir habis */}
        {!isPro && quotaPercent >= 66 && (
          <div className="card p-5 mb-8 border-brand-200 bg-brand-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Crown className="w-5 h-5 text-brand-500 flex-shrink-0" />
              <div>
                <p className="font-semibold text-sm">Upgrade ke Pro — Rp 49.000/bulan</p>
                <p className="text-xs text-muted-foreground">Generate unlimited, export PDF & DOCX, prioritas support</p>
              </div>
            </div>
            <Link href="/harga" className="btn-primary text-sm whitespace-nowrap">
              Lihat Paket
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Dokumen List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Dokumen Kamu</h2>
            <span className="badge badge-muted">{docs.length} dokumen</span>
          </div>

          {docs.length > 0 ? (
            <div className="space-y-3">
              {docs.map((d) => (
                <div key={d.id} className="card p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-brand-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{d.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="badge badge-muted text-xs">
                          {TEMPLATE_LABELS[d.template_slug] || d.template_slug}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {new Date(d.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/share/${d.id}`}
                    className="flex-shrink-0 text-xs text-brand-600 font-medium hover:text-brand-700 transition-colors flex items-center gap-1"
                  >
                    Lihat
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-muted flex items-center justify-center">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">Belum ada dokumen</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Generate dokumen pertamamu sekarang — gratis, cepat, profesional.
              </p>
              <Link href="/generator/surat-lamaran-kerja" className="btn-primary inline-flex">
                <Zap className="w-4 h-4" />
                Generate Sekarang
              </Link>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
