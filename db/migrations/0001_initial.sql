-- Cahmales DB schema (Postgres native, tanpa Supabase)
-- Self-contained: pakai schema `app` untuk user management (bukan auth.users Supabase)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- APP SCHEMA — user management
-- ============================================================
CREATE SCHEMA IF NOT EXISTS app;

CREATE TABLE app.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  is_admin BOOLEAN NOT NULL DEFAULT false,
  is_pro BOOLEAN NOT NULL DEFAULT false,
  pro_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_app_users_email ON app.users(email);

CREATE TABLE app.sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_app_sessions_token ON app.sessions(token);
CREATE INDEX idx_app_sessions_user ON app.sessions(user_id);

-- ============================================================
-- PUBLIC — domain tables (nama + struktur sama dengan versi Supabase, biar code Next.js jalan tanpa refactor besar)
-- ============================================================

-- PROFILES (extend app.users) — biar Next.js existing queries tetap jalan
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,                                              -- = app.users.id
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'business')),
  quota_used INTEGER NOT NULL DEFAULT 0,
  quota_limit INTEGER NOT NULL DEFAULT 3,
  is_admin BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_email ON public.profiles(email);

-- Auto-create profile saat user register
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, tier, quota_limit)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.full_name,
    'free',
    3
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_app_user_created
  AFTER INSERT ON app.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- DOCUMENT TEMPLATES
-- ============================================================
CREATE TABLE public.document_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  template_html TEXT NOT NULL,
  fields_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  usage_count INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  seo_keywords TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_templates_slug ON public.document_templates(slug);
CREATE INDEX idx_templates_category ON public.document_templates(category);
CREATE INDEX idx_templates_active ON public.document_templates(is_active) WHERE is_active = true;

-- ============================================================
-- GENERATED DOCUMENTS
-- ============================================================
CREATE TABLE public.generated_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.document_templates(id) ON DELETE SET NULL,
  template_slug TEXT NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  content_html TEXT,
  form_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_prompt TEXT,
  ai_model TEXT,
  tokens_used INTEGER,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  share_slug TEXT UNIQUE,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_documents_user ON public.generated_documents(user_id);
CREATE INDEX idx_documents_template ON public.generated_documents(template_slug);
CREATE INDEX idx_documents_share ON public.generated_documents(share_slug) WHERE share_slug IS NOT NULL;
CREATE INDEX idx_documents_created ON public.generated_documents(created_at DESC);

-- ============================================================
-- SEO KEYWORDS
-- ============================================================
CREATE TABLE public.seo_keywords (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  keyword TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT,
  search_volume INTEGER,
  difficulty INTEGER,
  target_word_count INTEGER DEFAULT 1500,
  is_used BOOLEAN NOT NULL DEFAULT false,
  article_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_seo_keywords_used ON public.seo_keywords(is_used);
CREATE INDEX idx_seo_keywords_category ON public.seo_keywords(category);

-- ============================================================
-- SEO ARTICLES
-- ============================================================
CREATE TABLE public.seo_articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  keyword_id UUID REFERENCES public.seo_keywords(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  meta_description TEXT,
  content_html TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  faq JSONB DEFAULT '[]'::jsonb,
  related_keywords TEXT[],
  quality_score INTEGER,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  indexed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_articles_slug ON public.seo_articles(slug);
CREATE INDEX idx_articles_published ON public.seo_articles(is_published) WHERE is_published = true;
CREATE INDEX idx_articles_keyword ON public.seo_articles(keyword_id);

-- Link keyword → article setelah generate
ALTER TABLE public.seo_keywords
  ADD CONSTRAINT fk_seo_keywords_article
  FOREIGN KEY (article_id) REFERENCES public.seo_articles(id) ON DELETE SET NULL;

-- ============================================================
-- CONTENT ENGINE LOGS
-- ============================================================
CREATE TABLE public.content_engine_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  keyword_id UUID REFERENCES public.seo_keywords(id) ON DELETE SET NULL,
  article_id UUID REFERENCES public.seo_articles(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('generate', 'quality_check', 'index', 'publish')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'success', 'failed')),
  tokens_used INTEGER,
  duration_ms INTEGER,
  error_message TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_logs_keyword ON public.content_engine_logs(keyword_id);
CREATE INDEX idx_logs_status ON public.content_engine_logs(status);
CREATE INDEX idx_logs_created ON public.content_engine_logs(created_at DESC);

-- ============================================================
-- SITEMAP SUBMISSIONS
-- ============================================================
CREATE TABLE public.sitemap_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sitemap_url TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  response TEXT,
  urls_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sitemap_status ON public.sitemap_submissions(status);

-- ============================================================
-- SUBSCRIPTIONS (Midtrans)
-- ============================================================
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('pro', 'business')),
  midtrans_order_id TEXT UNIQUE,
  midtrans_transaction_id TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'cancelled')),
  payment_type TEXT,
  snap_token TEXT,
  snap_url TEXT,
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subs_user ON public.subscriptions(user_id);
CREATE INDEX idx_subs_status ON public.subscriptions(status);
CREATE INDEX idx_subs_expires ON public.subscriptions(expires_at) WHERE status = 'paid';

-- ============================================================
-- CV ANALYSES
-- ============================================================
CREATE TABLE public.cv_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES app.users(id) ON DELETE CASCADE,
  original_cv TEXT NOT NULL,
  job_description TEXT,
  ats_score INTEGER CHECK (ats_score >= 0 AND ats_score <= 100),
  keyword_match INTEGER,
  format_score INTEGER,
  length_score INTEGER,
  contact_score INTEGER,
  matched_keywords TEXT[],
  missing_keywords TEXT[],
  suggestions JSONB DEFAULT '[]'::jsonb,
  optimized_cv TEXT,
  ai_model TEXT,
  tokens_used INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cv_user ON public.cv_analyses(user_id);
CREATE INDEX idx_cv_score ON public.cv_analyses(ats_score DESC);

-- ============================================================
-- USEFUL VIEWS
-- ============================================================
CREATE OR REPLACE VIEW public.user_stats AS
SELECT
  u.id AS user_id,
  u.email,
  u.full_name,
  u.is_admin,
  p.tier,
  p.quota_used,
  p.quota_limit,
  (SELECT COUNT(*) FROM public.generated_documents gd WHERE gd.user_id = u.id) AS documents_count,
  (SELECT COUNT(*) FROM public.cv_analyses ca WHERE ca.user_id = u.id) AS cv_analyses_count,
  (SELECT MAX(created_at) FROM public.generated_documents gd WHERE gd.user_id = u.id) AS last_document_at,
  u.created_at AS joined_at
FROM app.users u
LEFT JOIN public.profiles p ON p.id = u.id;

-- ============================================================
-- FUNCTIONS (mirror dari versi Supabase)
-- ============================================================
CREATE OR REPLACE FUNCTION public.check_user_quota(p_user_id UUID)
RETURNS TABLE(allowed BOOLEAN, used INTEGER, limit_count INTEGER, tier TEXT) AS $$
DECLARE
  v_used INTEGER;
  v_limit INTEGER;
  v_tier TEXT;
BEGIN
  SELECT quota_used, quota_limit, tier INTO v_used, v_limit, v_tier
  FROM public.profiles WHERE id = p_user_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 'free'::TEXT;
  ELSE
    RETURN QUERY SELECT (v_used < v_limit), v_used, v_limit, v_tier;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.increment_user_quota(p_user_id UUID, p_amount INTEGER DEFAULT 1)
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles
  SET quota_used = quota_used + p_amount,
      updated_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.increment_template_usage(p_template_slug TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE public.document_templates
  SET usage_count = usage_count + 1,
      updated_at = NOW()
  WHERE slug = p_template_slug;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- SEED default admin user (password: admin123 — WAJIB GANTI setelah deploy)
-- bcrypt hash untuk 'admin123':
-- $2a$10$X7VjJWbpZ9KEzN5xRzcKYe6jKlqrNZ3KQq5R5J9zZ3qQqQqQqQqQq (placeholder)
-- ============================================================
-- (Admin user di-seed manual via script setelah migrate)

-- Done.
SELECT 'cahmales schema ready ✅' AS status;