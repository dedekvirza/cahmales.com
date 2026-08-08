'use client';
import { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Trash2, X, ChevronLeft, ChevronRight, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

const PAGE_SIZE = 20;

interface Keyword {
  id: string;
  keyword: string;
  category: string | null;
  estimated_volume: number | null;
  difficulty: number | null;
  created_at: string;
}

const SIDEBAR_LINKS = [
  { href: '/admin', icon: '📊', label: 'Dashboard' },
  { href: '/admin/users', icon: '👥', label: 'Pengguna' },
  { href: '/admin/documents', icon: '📄', label: 'Dokumen' },
  { href: '/admin/seo', icon: '🔍', label: 'SEO & Konten' },
  { href: '/admin/keywords', icon: '🔑', label: 'Keywords', active: true },
  { href: '/admin/settings', icon: '⚙️', label: 'Pengaturan' },
];

function Sidebar() {
  return (
    <aside className="sidebar flex flex-col">
      <div className="p-6 border-b border-border">
        <a href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
            <span className="text-white text-lg">📝</span>
          </div>
          <div>
            <p className="font-bold text-lg">Cahmales</p>
            <p className="text-xs text-muted-foreground">Admin Panel</p>
          </div>
        </a>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {SIDEBAR_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={`sidebar-link ${link.active ? 'active' : ''}`}
          >
            <span className="text-lg">{link.icon}</span>
            {link.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}

function AddModal({ onClose, onAdd }: { onClose: () => void; onAdd: () => void }) {
  const [form, setForm] = useState({ keyword: '', category: '', estimated_volume: '', difficulty: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.keyword.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: form.keyword.trim(),
          category: form.category.trim() || null,
          estimated_volume: form.estimated_volume ? Number(form.estimated_volume) : null,
          difficulty: form.difficulty ? Number(form.difficulty) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan');
      onAdd();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-md mx-4 animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-semibold text-lg">Tambah Keyword</h2>
          <button onClick={onClose} className="btn-ghost p-2 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
          <div>
            <label className="label mb-1.5 block">Keyword <span className="text-red-500">*</span></label>
            <input
              className="input"
              placeholder="contoh: belajar react hooks"
              value={form.keyword}
              onChange={e => setForm(f => ({ ...f, keyword: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="label mb-1.5 block">Kategori</label>
            <input
              className="input"
              placeholder="contoh: programming"
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label mb-1.5 block">Search Volume</label>
              <input
                className="input"
                type="number"
                min="0"
                placeholder="0"
                value={form.estimated_volume}
                onChange={e => setForm(f => ({ ...f, estimated_volume: e.target.value }))}
              />
            </div>
            <div>
              <label className="label mb-1.5 block">Difficulty (0-100)</label>
              <input
                className="input"
                type="number"
                min="0"
                max="100"
                placeholder="0"
                value={form.difficulty}
                onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Batal</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ id, name, onClose, onDelete }: { id: string; name: string; onClose: () => void; onDelete: () => void }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/keywords?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Gagal menghapus');
      }
      onDelete();
      onClose();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-sm mx-4 animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="font-semibold text-lg text-center mb-2">Hapus Keyword?</h2>
          <p className="text-sm text-muted-foreground text-center mb-6">
            <span className="font-medium text-foreground">&ldquo;{name}&rdquo;</span> akan dihapus permanen.
          </p>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
            <button onClick={handleDelete} disabled={loading} className="btn-primary flex-1 bg-red-600 hover:bg-red-700">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Hapus'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DifficultyBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="badge badge-muted">—</span>;
  const color = value < 30 ? 'bg-emerald-100 text-emerald-700' : value < 70 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700';
  return <span className={`badge ${color}`}>{value}</span>;
}

export default function KeywordsPage() {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Keyword | null>(null);

  const fetchKeywords = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/keywords');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat');
      setKeywords(data.keywords || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchKeywords(); }, []);

  const categories = useMemo(() => {
    const cats = [...new Set(keywords.map(k => k.category).filter(Boolean))].sort();
    return cats as string[];
  }, [keywords]);

  const filtered = useMemo(() => {
    let result = keywords;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(k => k.keyword.toLowerCase().includes(q));
    }
    if (categoryFilter) {
      result = result.filter(k => k.category === categoryFilter);
    }
    return result;
  }, [keywords, search, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, categoryFilter]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold">Keywords</h1>
              <p className="text-muted-foreground">Kelola SEO keywords</p>
            </div>
            <button onClick={() => setShowAdd(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Tambah
            </button>
          </div>

          {/* Filters */}
          <div className="flex gap-3 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                className="input pl-10"
                placeholder="Cari keyword..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input w-48"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="">Semua Kategori</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={fetchKeywords} disabled={loading} className="btn-ghost p-2.5 rounded-lg" title="Refresh">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Table */}
          <div className="card overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <AlertCircle className="w-8 h-8 text-red-500" />
                <p className="text-red-600 font-medium">{error}</p>
                <button onClick={fetchKeywords} className="btn-secondary text-sm">Coba Lagi</button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <Search className="w-8 h-8 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">
                  {search || categoryFilter ? 'Tidak ada hasil' : 'Belum ada keyword'}
                </p>
                {!search && !categoryFilter && (
                  <button onClick={() => setShowAdd(true)} className="btn-primary text-sm mt-2">
                    <Plus className="w-4 h-4" /> Tambah Keyword
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Keyword</th>
                        <th>Kategori</th>
                        <th>Search Volume</th>
                        <th>Difficulty</th>
                        <th>Dibuat</th>
                        <th className="w-16"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(k => (
                        <tr key={k.id}>
                          <td className="font-medium">{k.keyword}</td>
                          <td>
                            {k.category
                              ? <span className="badge badge-brand">{k.category}</span>
                              : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="text-muted-foreground">
                            {k.estimated_volume?.toLocaleString('id-ID') ?? '—'}
                          </td>
                          <td><DifficultyBadge value={k.difficulty} /></td>
                          <td className="text-muted-foreground text-xs">
                            {new Date(k.created_at).toLocaleDateString('id-ID')}
                          </td>
                          <td>
                            <button
                              onClick={() => setDeleteTarget(k)}
                              className="btn-ghost p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-6 py-4 border-t border-border">
                    <p className="text-sm text-muted-foreground">
                      Menampilkan {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} dari {filtered.length}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="btn-ghost p-2 rounded-lg disabled:opacity-40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-medium px-3">
                        {currentPage} / {totalPages}
                      </span>
                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="btn-ghost p-2 rounded-lg disabled:opacity-40"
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
      </main>

      {showAdd && <AddModal onClose={() => setShowAdd(false)} onAdd={fetchKeywords} />}
      {deleteTarget && (
        <DeleteModal
          id={deleteTarget.id}
          name={deleteTarget.keyword}
          onClose={() => setDeleteTarget(null)}
          onDelete={fetchKeywords}
        />
      )}
    </div>
  );
}
