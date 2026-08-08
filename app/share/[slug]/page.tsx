import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { queryOne } from '@/lib/db/client';
import { APP } from '@/lib/config';
import { JsonLd } from '@/components/JsonLd';
import { webAppSchema } from '@/lib/seo/schema';
import { FileText, Zap } from 'lucide-react';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  
  const doc = await queryOne<{
    id: string;
    title: string | null;
    template_slug: string;
    content: string;
    created_at: string;
  }>(`
    SELECT id, title, template_slug, content, created_at 
    FROM public.generated_documents 
    WHERE (id::text = $1 OR share_slug = $1) AND is_public = true 
    LIMIT 1
  `, [slug]);

  if (!doc) {
    return { title: 'Dokumen Tidak Ditemukan — Cahmales' };
  }

  const title = doc.title || `Dokumen ${doc.template_slug.replace(/-/g, ' ')}`;
  const description = doc.content?.slice(0, 160).replace(/\n/g, ' ').trim() || `Dokumen yang di-generate dengan AI oleh Cahmales`;

  return {
    title: `${title} — Cahmales`,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      url: `${APP.url}/share/${slug}`,
    },
    twitter: { card: 'summary', title, description },
  };
}

export default async function SharePage({ params }: Props) {
  const { slug } = await params;

  const doc = await queryOne<{
    id: string;
    title: string | null;
    template_slug: string;
    content: string;
    content_html: string | null;
    form_data: Record<string, unknown>;
    created_at: string;
  }>(`
    SELECT id, title, template_slug, content, content_html, form_data, created_at 
    FROM public.generated_documents 
    WHERE (id::text = $1 OR share_slug = $1) AND is_public = true 
    LIMIT 1
  `, [slug]);

  if (!doc) notFound();

  const title = doc.title || `Dokumen ${doc.template_slug.replace(/-/g, ' ')}`;
  const jsonLd = webAppSchema({
    name: `Cahmales Share — ${title}`,
    description: 'Shareable AI-generated document from Cahmales',
    url: `${APP.url}/share/${slug}`,
  });

  const formattedDate = new Date(doc.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <JsonLd data={jsonLd} />

      {/* Header */}
      <header style={{ borderBottom: '1px solid #e5e5e5', position: 'sticky', top: 0, background: 'white', zIndex: 50 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', fontSize: '1.25rem', color: '#2563eb', textDecoration: 'none' }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText style={{ width: 16, height: 16, color: 'white' }} />
            </div>
            <span>Cahmales</span>
          </Link>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '0.5rem', background: '#2563eb', color: 'white', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none' }}>
            <Zap style={{ width: 16, height: 16 }} />
            Generate Surat Kamu
          </Link>
        </div>
      </header>

      {/* Document */}
      <main style={{ padding: '3rem 1.5rem' }}>
        <div style={{ maxWidth: '210mm', margin: '0 auto', background: 'white', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)', padding: '3rem', minHeight: '297mm', fontFamily: 'Georgia, serif', fontSize: '12pt', lineHeight: 1.6 }}>
          {/* Document Meta */}
          <div style={{ borderBottom: '2px solid #e5e5e5', paddingBottom: '1rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.25rem', color: '#111' }}>{title}</h1>
              <p style={{ color: '#666', fontSize: '0.875rem' }}>
                {doc.template_slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </p>
            </div>
            <div style={{ textAlign: 'right', color: '#666', fontSize: '0.75rem' }}>
              <p>Dibuat dengan</p>
              <p style={{ fontWeight: 600, color: '#2563eb' }}>Cahmales AI</p>
              <p>{formattedDate}</p>
            </div>
          </div>

          {/* Document Content */}
          {doc.content_html ? (
            <div
              style={{ color: '#111' }}
              dangerouslySetInnerHTML={{ __html: doc.content_html }}
            />
          ) : (
            <div style={{ whiteSpace: 'pre-wrap', color: '#111' }}>
              {doc.content}
            </div>
          )}
        </div>

        {/* CTA */}
        <div style={{ maxWidth: '210mm', margin: '2rem auto', textAlign: 'center' }}>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '0.75rem', padding: '1.5rem', display: 'inline-block' }}>
            <p style={{ marginBottom: '0.75rem', color: '#1e40af', fontWeight: 500 }}>
              Butuh buat surat serupa?
            </p>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', borderRadius: '0.5rem', background: '#2563eb', color: 'white', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none' }}>
              <Zap style={{ width: 16, height: 16 }} />
              Generate Surat Kamu Sekarang
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #e5e5e5', padding: '1.5rem 0', textAlign: 'center', color: '#666', fontSize: '0.875rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 1.5rem' }}>
          <p>© {new Date().getFullYear()} Cahmales. Generator dokumen resmi AI untuk Indonesia.</p>
        </div>
      </footer>

      {/* Print Styles */}
      <style>{`
        @media print {
          header, footer, a { display: none !important; }
          main { padding: 0 !important; }
          div[style*="max-width: '210mm'"] { box-shadow: none !important; margin: 0 !important; padding: 2rem !important; }
        }
      `}</style>
    </>
  );
}
