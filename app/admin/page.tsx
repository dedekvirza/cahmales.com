'use client';
import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Users, FileText, Search, Settings, 
  ChevronRight, TrendingUp, Clock, Sparkles, Database,
  CheckCircle2, AlertCircle, Loader2, RefreshCw, Play
} from 'lucide-react';

const SIDEBAR_LINKS = [
  { href: '/admin', icon: LayoutDashboard, label: 'Dashboard', active: true },
  { href: '/admin/users', icon: Users, label: 'Pengguna' },
  { href: '/admin/documents', icon: FileText, label: 'Dokumen' },
  { href: '/admin/seo', icon: Search, label: 'SEO & Konten' },
  { href: '/admin/settings', icon: Settings, label: 'Pengaturan' },
];

function StatCard({ label, value, icon: Icon, trend, color }: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: string;
  color: string;
}) {
  return (
    <div className="card p-6 hover:shadow-card-hover transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
        {trend && (
          <span className="flex items-center text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
            <TrendingUp className="w-3 h-3 mr-1" />
            {trend}
          </span>
        )}
      </div>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
    </div>
  );
}

type LogStatus = 'running' | 'completed' | 'failed' | 'pending';

interface ContentLog {
  id: string;
  template_slug: string;
  status: LogStatus;
  started_at: string;
  completed_at?: string;
  keywords_count?: number;
  articles_created?: number;
  error_message?: string;
}

function ContentEnginePanel() {
  const [logs, setLogs] = useState<ContentLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/analytics', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token') || ''}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(data.recent_logs || []);
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const triggerContentEngine = async () => {
    setRunning(true);
    try {
      await fetch('/api/admin/content-engine/generate', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token') || ''}` }
      });
      setTimeout(fetchLogs, 1000);
    } catch (err) {
      console.error('Failed to trigger engine:', err);
    }
    setTimeout(() => setRunning(false), 3000);
  };

  useEffect(() => { fetchLogs(); }, []);

  const statusIcon = (status: LogStatus) => {
    switch (status) {
      case 'running':
        return <Loader2 className="w-4 h-4 animate-spin text-violet-600" />;
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-zinc-400" />;
    }
  };

  const statusBadge = (status: LogStatus) => {
    const classes: Record<LogStatus, string> = {
      running: 'bg-violet-100 text-violet-700',
      completed: 'bg-emerald-100 text-emerald-700',
      failed: 'bg-red-100 text-red-700',
      pending: 'bg-zinc-100 text-zinc-600'
    };
    const labels: Record<LogStatus, string> = {
      running: 'Berjalan',
      completed: 'Selesai',
      failed: 'Gagal',
      pending: 'Menunggu'
    };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${classes[status]}`}>
        {statusIcon(status)}
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="font-semibold">Content Engine</h3>
            <p className="text-sm text-muted-foreground">Auto-generate SEO articles</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="btn-ghost p-2 rounded-lg"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={triggerContentEngine}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg font-medium text-sm hover:bg-violet-700 transition-colors disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            {running ? 'Memulai...' : 'Jalankan'}
          </button>
        </div>
      </div>
      
      <div className="divide-y divide-border">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Database className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>Belum ada aktivitas</p>
            <p className="text-sm">Jalankan content engine untuk memulai</p>
          </div>
        ) : (
          logs.slice(0, 5).map((log) => (
            <div key={log.id} className="p-4 hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {statusIcon(log.status)}
                  <div>
                    <p className="font-medium text-sm">{log.template_slug || 'Unknown'}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.started_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {log.keywords_count !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {log.keywords_count} keywords
                    </span>
                  )}
                  {log.articles_created !== undefined && (
                    <span className="text-xs font-medium text-violet-600">
                      {log.articles_created} artikel
                    </span>
                  )}
                  {statusBadge(log.status)}
                </div>
              </div>
              {log.error_message && (
                <p className="mt-2 text-xs text-red-500 bg-red-50 px-2 py-1 rounded">
                  {log.error_message}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({ total_users: 0, total_documents: 0, published_articles: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/analytics');
        if (res.ok) {
          const data = await res.json();
          setStats(data.metrics);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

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
          {SIDEBAR_LINKS.map((link) => (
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
        
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-violet-50">
            <div className="w-8 h-8 rounded-full bg-violet-200 flex items-center justify-center text-violet-700 font-semibold text-sm">
              A
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">Admin</p>
              <p className="text-xs text-muted-foreground truncate">admin@cahmales.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Selamat datang di panel admin Cahmales</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard
              label="Total Pengguna"
              value={loading ? '...' : stats.total_users.toLocaleString('id-ID')}
              icon={Users}
              trend="+12%"
              color="bg-violet-100 text-violet-600"
            />
            <StatCard
              label="Dokumen Dibuat"
              value={loading ? '...' : stats.total_documents.toLocaleString('id-ID')}
              icon={FileText}
              trend="+8%"
              color="bg-emerald-100 text-emerald-600"
            />
            <StatCard
              label="Artikel Published"
              value={loading ? '...' : stats.published_articles.toLocaleString('id-ID')}
              icon={Search}
              color="bg-amber-100 text-amber-600"
            />
          </div>

          {/* Content Engine Panel */}
          <div className="mb-8">
            <ContentEnginePanel />
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="font-semibold mb-4">Aksi Cepat</h3>
              <div className="space-y-2">
                <a href="/admin/templates" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-violet-600" />
                    </div>
                    <span className="font-medium">Kelola Template</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </a>
                <a href="/admin/keywords" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Search className="w-5 h-5 text-emerald-600" />
                    </div>
                    <span className="font-medium">Kelola Keywords</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </a>
                <a href="/admin/users" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <Users className="w-5 h-5 text-amber-600" />
                    </div>
                    <span className="font-medium">Kelola Pengguna</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-semibold mb-4">System Status</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span>Database Connection</span>
                  </div>
                  <span className="text-sm text-emerald-600 font-medium">Online</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span>AI Engine (GPT-4o)</span>
                  </div>
                  <span className="text-sm text-emerald-600 font-medium">Active</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span>Content Engine</span>
                  </div>
                  <span className="text-sm text-emerald-600 font-medium">Ready</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <span>API Rate Limit</span>
                  </div>
                  <span className="text-sm text-amber-600 font-medium">75% used</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
