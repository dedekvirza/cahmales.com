import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://cahmales.com'),
  title: {
    default: 'Cahmales — Buat Dokumen Resmi & Surat Lamaran dalam 30 Detik',
    template: '%s — Cahmales'
  },
  description: 'Generate surat lamaran kerja, CV ATS, surat keputusan, surat keterangan, dan dokumen resmi lainnya dengan AI. Gratis, profesional, 100% bahasa Indonesia.',
  keywords: ['surat lamaran kerja', 'CV ATS', 'surat keputusan', 'surat keterangan', 'dokumen resmi', 'generator surat', 'AI', 'generator dokumen'],
  authors: [{ name: 'Cahmales', url: 'https://cahmales.com' }],
  openGraph: {
    title: 'Cahmales — Generator Dokumen Resmi AI',
    description: 'Buat dokumen resmi & surat lamaran kerja dalam 30 detik. Gratis, profesional, AI-powered.',
    url: 'https://cahmales.com',
    siteName: 'Cahmales',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Cahmales — Generator Dokumen Resmi AI untuk Indonesia',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cahmales — Generator Dokumen Resmi AI',
    description: 'Buat dokumen resmi & surat lamaran kerja dalam 30 detik.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true }
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Header />
        <main className="min-h-screen">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
