import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { query } from '@/lib/db/client';
import { articleSchema, breadcrumbSchema } from '@/lib/seo/schema';
import { CopyLinkButton } from './CopyLinkButton';

type Article = {
  id: string;
  slug: string;
  title: string;
  meta_description: string | null;
  content_html: string;
  content_text: string | null;
  word_count: number | null;
  og_image_url: string | null;
  published_at: string | null;
  updated_at: string | null;
};

// Indonesian date formatter
function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function readingTime(wordCount: number | null): number {
  return Math.max(1, Math.ceil((wordCount ?? 300) / 200));
}

export async function generateStaticParams() {
  const articles = await query<{ slug: string }>(
    'SELECT slug FROM public.seo_articles'
  );
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const articles = await query<Article>(
    'SELECT title, meta_description, og_image_url FROM public.seo_articles WHERE slug = $1 LIMIT 1',
    [slug]
  );
  const data = articles[0] || null;

  if (!data) return { title: 'Artikel Tidak Ditemukan' };
  return {
    title: data.title,
    description: data.meta_description ?? undefined,
    openGraph: {
      title: data.title,
      description: data.meta_description ?? undefined,
      images: data.og_image_url ? [{ url: data.og_image_url }] : undefined
    }
  };
}

export default async function ArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  
  const articles = await query<Article>(
    'SELECT * FROM public.seo_articles WHERE slug = $1 LIMIT 1',
    [slug]
  );
  const article = articles[0] || null;

  if (!article) notFound();

  // Related: 3 other published articles, exclude current
  const { rows: related } = await supabase
    .from<Article>('seo_articles')
    .select('id, slug, title, meta_description, published_at')
    .eq('status', 'published')
    .neq('id', article.id)
    .order('published_at', { ascending: false })
    .limit(3);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://cahmales.com';
  const articleUrl = `${siteUrl}/blog/${article.slug}`;

  const jsonLd = articleSchema({
    title: article.title,
    description: article.meta_description ?? '',
    published_at: article.published_at ?? undefined,
    updated_at: article.updated_at ?? undefined,
    url: articleUrl,
    image: article.og_image_url ?? undefined
  });

  const breadcrumbJsonLd = breadcrumbSchema([
    { name: 'Home', url: siteUrl },
    { name: 'Blog', url: `${siteUrl}/blog` },
    { name: article.title, url: articleUrl }
  ]);

  const mins = readingTime(article.word_count);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
          <ol className="flex items-center gap-2">
            <li><Link href="/" className="hover:text-blue-600">Home</Link></li>
            <li aria-hidden>/</li>
            <li><Link href="/blog" className="hover:text-blue-600">Blog</Link></li>
            <li aria-hidden>/</li>
            <li className="text-gray-800 truncate max-w-xs" aria-current="page">
              {article.title}
            </li>
          </ol>
        </nav>

        {/* Article header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold leading-tight text-gray-900 mb-4">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
            {article.published_at && (
              <time dateTime={article.published_at}>
                {formatDate(article.published_at)}
              </time>
            )}
            <span>{mins} menit baca</span>
            <span>Cahmales</span>
          </div>
        </header>

        {/* OG Image */}
        {article.og_image_url && (
          <img
            src={article.og_image_url}
            alt={article.title}
            className="w-full rounded-lg mb-8 aspect-video object-cover"
          />
        )}

        {/* Content */}
        <article
          className="prose prose-lg max-w-none"
          dangerouslySetInnerHTML={{ __html: article.content_html }}
        />

        {/* Share */}
        <div className="mt-10 pt-6 border-t flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700">Bagikan:</span>
          <CopyLinkButton />
        </div>

        {/* Back */}
        <div className="mt-6">
          <Link href="/blog" className="text-blue-600 hover:underline text-sm">
            ← Kembali ke Blog
          </Link>
        </div>

        {/* Related */}
        {related && related.length > 0 && (
          <section className="mt-12 pt-8 border-t">
            <h2 className="text-xl font-semibold mb-6">Artikel Terkait</h2>
            <ul className="space-y-4">
              {related.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/blog/${r.slug}`}
                    className="block p-4 rounded-lg border hover:border-blue-400 hover:shadow-sm transition-shadow"
                  >
                    <h3 className="font-medium text-gray-900 hover:text-blue-600">
                      {r.title}
                    </h3>
                    {r.meta_description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                        {r.meta_description}
                      </p>
                    )}
                    {r.published_at && (
                      <time className="text-xs text-gray-400 mt-2 block">
                        {formatDate(r.published_at)}
                      </time>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}


