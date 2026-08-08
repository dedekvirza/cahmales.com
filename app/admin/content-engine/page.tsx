'use client';
import { useState, useEffect, useCallback } from 'react';
import { 
  Sparkles, Search, FileText, Loader2, CheckCircle2, 
  AlertCircle, Clock, ChevronLeft, ChevronRight, RefreshCw, Play, X
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  slug: string | null;
  word_count: number | null;
  status: string;
  created_at: string;
  keyword?: { keyword: string } | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: React.ElementType }> = {
  published: { label: 'Published', class: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  review: { label: 'Review', class: 'bg-amber-100 text-amber-700', icon: Clock },
  draft: { label: 'Draft', class: 'bg-zinc-100 text-zinc-600', icon: FileText },
  failed: { label: 'Failed', class: 'bg-red-100 text-red-700', icon: AlertCircle },
};

export default function ContentEnginePage() {
  const [keyword, setKeyword] = useState('');
  const [count, setCount] = useState(1);
  const [targetWordCount, setTargetWordCount] = useState(800);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; error?: string; stats?: Record<string, number> } | null>(null);

  const [articles, setArticles] = useState<Article[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loadingArticles, setLoadingArticles] = useState(false);

  const fetchArticles = useCallback(async (page = 1) => {
    setLoadingArticles(true);
    try {
      const res = await fetch(`/api/admin/content-engine/articles?page=${page}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles);
        setPagination(data.pagination);
      }
    } catch {
      // silent fail
    } finally {
      setLoadingArticles(false);
    }
  }, []);

  useEffect(() => { fetchArticles(); }, [fetchArticles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch('/api/admin/content-engine/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: keyword.trim(), count, target_word_count: targetWordCount })
      });
      const data = await res.json();
      setResult(res.ok ? { success: true, stats: data.stats } : { error: data.error || 'Generation failed' });
    } catch {
      setResult({ error: 'Network error' });
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: string) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
    const Icon = cfg.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${cfg.class}`}>
        <Icon className="w-3 h-3" />
        {cfg.label}
      </span>
    );
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="sidebar flex flex-col">
        <div className="p-6 border-b border-border">
          <a href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-lg">Cahmales</p>
              <p className="text-xs text-muted-foreground">Admin Panel</p>
            </div>
          </a>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {[
            { href: '/admin', icon: Search, label: 'Dashboard' },
            { href: '/admin/content-engine', icon: Sparkles, label: 'Content Engine', active: true },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`sidebar-link ${link.active ? 'active' : ''}`}
            >
              <link.icon className="w-5 h-5" />
              {link.label}
              {link.active && <ChevronRight className="w-4 h-4 ml-auto" />}
            </a>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 ml-64">
        <div className="p-8 max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold">Content Engine</h1>
            <p className="text-muted-foreground">SEO Article Generator — generate articles from keywords</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Generator Form */}
            <div className="lg:col-span-1">
              <div className="card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-violet-600" />
                  </div>
                  <div>
                    <h2 className="font-semibold">Generate Article</h2>
                    <p className="text-xs text-muted-foreground">Single keyword mode</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Keyword</label>
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="contoh: cara membuat surat izin"
                      className="h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Article Count</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={count}
                      onChange={(e) => setCount(parseInt(e.target.value) || 1)}
                      className="h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Target Word Count</label>
                    <input
                      type="number"
                      min={200}
                      max={5000}
                      value={targetWordCount}
                      onChange={(e) => setTargetWordCount(parseInt(e.target.value) || 800)}
                      className="h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !keyword.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg font-medium text-sm hover:bg-violet-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    {submitting ? 'Generating...' : 'Generate'}
                  </button>
                </form>

                {/* Result */}
                {result && (
                  <div className={`mt-4 p-4 rounded-lg text-sm ${result.success ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {result.success ? (
                      <div className="space-y-1">
                        <p className="font-medium">✓ Success</p>
                        {result.stats && (
                          <div className="text-xs space-y-0.5">
                            <p>Generated: {result.stats.generated ?? '—'}</p>
                            <p>Published: {result.stats.published ?? '—'}</p>
                            <p>Rejected: {result.stats.rejected ?? '—'}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p>✗ {result.error}</p>
                    )}
                    <button
                      onClick={() => setResult(null)}
                      className="absolute top-2 right-2 p-1 opacity-60 hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Articles Table */}
            <div className="lg:col-span-2">
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h2 className="font-semibold">Generated Articles</h2>
                      <p className="text-xs text-muted-foreground">{pagination?.total ?? '—'} total</p>
                    </div>
                  </div>
                  <button
                    onClick={() => fetchArticles(pagination?.page ?? 1)}
                    className="p-2 rounded-lg hover:bg-muted transition-colors"
                    title="Refresh"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingArticles ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {loadingArticles ? (
                  <div className="flex items-center justify-center py-16 text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading...
                  </div>
                ) : articles.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    <FileText className="w-8 h-8 mb-2 opacity-40" />
                    <p className="text-sm">No articles yet</p>
                    <p className="text-xs">Generate articles to see them here</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="text-left font-medium text-muted-foreground px-4 py-3">Title</th>
                            <th className="text-left font-medium text-muted-foreground px-4 py-3">Keyword</th>
                            <th className="text-left font-medium text-muted-foreground px-4 py-3">Words</th>
                            <th className="text-left font-medium text-muted-foreground px-4 py-3">Status</th>
                            <th className="text-left font-medium text-muted-foreground px-4 py-3">Created</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {articles.map((article) => (
                            <tr key={article.id} className="hover:bg-muted/40 transition-colors">
                              <td className="px-4 py-3">
                                <span className="font-medium line-clamp-1">
                                  {article.title || <span className="text-muted-foreground italic">Untitled</span>}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {article.keyword?.keyword || '—'}
                              </td>
                              <td className="px-4 py-3 tabular-nums">
                                {article.word_count ?? '—'}
                              </td>
                              <td className="px-4 py-3">
                                {statusBadge(article.status)}
                              </td>
                              <td className="px-4 py-3 text-muted-foreground text-xs">
                                {new Date(article.created_at).toLocaleDateString('id-ID', {
                                  day: '2-digit', month: 'short', year: 'numeric'
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {pagination && pagination.totalPages > 1 && (
                      <div className="flex items-center justify-between p-4 border-t border-border">
                        <p className="text-xs text-muted-foreground">
                          Page {pagination.page} of {pagination.totalPages} · {pagination.total} articles
                        </p>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => fetchArticles(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="p-1.5 rounded-lg hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                            const p = i + 1;
                            return (
                              <button
                                key={p}
                                onClick={() => fetchArticles(p)}
                                className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                                  p === pagination.page
                                    ? 'bg-violet-600 text-white'
                                    : 'hover:bg-muted text-muted-foreground'
                                }`}
                              >
                                {p}
                              </button>
                            );
                          })}
                          <button
                            onClick={() => fetchArticles(pagination.page + 1)}
                            disabled={pagination.page >= pagination.totalPages}
                            className="p-1.5 rounded-lg hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
