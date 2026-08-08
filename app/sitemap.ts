// Updated by Cahmales SEO engine
import type { MetadataRoute } from 'next';
import { listAllTemplateSlugs } from '@/lib/templates';
import { APP } from '@/lib/config';

const CATEGORY_SLUGS = [
  'surat-lamaran-kerja', 'cv-ats', 'surat-keputusan-sk', 'surat-keterangan',
  'surat-izin', 'surat-perjanjian', 'surat-kuasa', 'berita-acara', 'surat-tugas'
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = APP.url;
  const now = new Date();

  const staticPages = [
    '',
    '/tentang-kami',
    '/blog',
    '/pricing'
  ].map((p) => ({
    url: `${baseUrl}${p}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7
  }));

  const generatorPages = CATEGORY_SLUGS.map((slug) => ({
    url: `${baseUrl}/generator/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8
  }));

  // Programmatic SEO per template (best-effort static since DB not queried here)
  const allSlugs = listAllTemplateSlugs();
  const programPages = allSlugs
    .filter((s) => !CATEGORY_SLUGS.includes(s))
    .map((slug) => ({
      url: `${baseUrl}/generator/${slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.6
    }));

  return [...staticPages, ...generatorPages, ...programPages];
}