-- ============================================================
-- 0001_initial.sql — Cahmales Database Schema
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'business')),
  subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'expired', 'cancelled', 'trial')),
  subscription_expires_at TIMESTAMPTZ,
  midtrans_subscription_id TEXT,
  monthly_generation_count INT DEFAULT 0,
  monthly_reset_at TIMESTAMPTZ DEFAULT (date_trunc('month', now() + interval '1 month')),
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_profiles_subscription ON profiles(subscription_tier, subscription_status);

-- ============================================================
-- DOCUMENT TEMPLATES (master data)
-- ============================================================
CREATE TABLE document_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL CHECK (category IN (
    'surat_lamaran', 'cv_ats', 'surat_keputusan', 'surat_keterangan',
    'surat_izin', 'surat_perjanjian', 'surat_kuasa', 'surat_tugas',
    'berita_acara', 'surat_permohonan', 'surat_undangan'
  )),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  fields JSONB NOT NULL,
  template_html TEXT NOT NULL,
  ai_prompt_template TEXT NOT NULL,
  example_output TEXT,
  seo_title TEXT,
  seo_description TEXT,
  seo_keywords TEXT[],
  is_active BOOLEAN DEFAULT true,
  is_premium BOOLEAN DEFAULT false,
  usage_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_template_category ON document_templates(category);
CREATE INDEX idx_template_slug ON document_templates(slug);
CREATE INDEX idx_template_active ON document_templates(is_active) WHERE is_active = true;

-- ============================================================
-- GENERATED DOCUMENTS (user document history)
-- ============================================================
CREATE TABLE generated_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  template_id UUID REFERENCES document_templates(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  input_data JSONB NOT NULL,
  output_html TEXT NOT NULL,
  output_text TEXT,
  ai_model TEXT DEFAULT 'gpt-4o-mini',
  tokens_used INT,
  generation_time_ms INT,
  is_shared BOOLEAN DEFAULT false,
  share_slug TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_doc_user ON generated_documents(user_id, created_at DESC);
CREATE INDEX idx_doc_template ON generated_documents(template_id);
CREATE INDEX idx_doc_category ON generated_documents(category);
CREATE INDEX idx_doc_shared ON generated_documents(share_slug) WHERE is_shared = true;

-- ============================================================
-- SEO KEYWORDS (tracked)
-- ============================================================
CREATE TABLE seo_keywords (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  keyword TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  target_url TEXT,
  category TEXT,
  search_intent TEXT CHECK (search_intent IN ('informational', 'transactional', 'navigational')),
  estimated_volume INT,
  keyword_difficulty INT,
  current_position INT,
  target_position INT DEFAULT 10,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'researching', 'writing', 'published', 'ranked', 'archived')),
  article_id UUID,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_keyword_status ON seo_keywords(status);
CREATE INDEX idx_keyword_intent ON seo_keywords(search_intent);

-- ============================================================
-- SEO ARTICLES (auto-generated content)
-- ============================================================
CREATE TABLE seo_articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  keyword_id UUID REFERENCES seo_keywords(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  meta_description TEXT,
  content_html TEXT NOT NULL,
  content_text TEXT,
  word_count INT,
  faq_schema JSONB,
  howto_schema JSONB,
  internal_links JSONB,
  og_image_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'archived')),
  quality_score INT,
  readability_score FLOAT,
  duplicate_score FLOAT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_article_status ON seo_articles(status);
CREATE INDEX idx_article_published ON seo_articles(published_at DESC) WHERE status = 'published';
CREATE INDEX idx_article_slug ON seo_articles(slug);

-- ============================================================
-- CONTENT ENGINE LOGS
-- ============================================================
CREATE TABLE content_engine_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_date DATE DEFAULT CURRENT_DATE,
  started_at TIMESTAMPTZ DEFAULT now(),
  finished_at TIMESTAMPTZ,
  status TEXT CHECK (status IN ('running', 'success', 'failed', 'paused')),
  keywords_processed INT DEFAULT 0,
  articles_generated INT DEFAULT 0,
  articles_published INT DEFAULT 0,
  articles_rejected INT DEFAULT 0,
  total_tokens_used INT DEFAULT 0,
  error_message TEXT,
  details JSONB
);

-- ============================================================
-- SITEMAP SUBMISSIONS
-- ============================================================
CREATE TABLE sitemap_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  url TEXT NOT NULL,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  status TEXT CHECK (status IN ('pending', 'submitted', 'indexed', 'error')),
  response_data JSONB,
  attempt_count INT DEFAULT 1
);

-- ============================================================
-- SUBSCRIPTIONS (Midtrans)
-- ============================================================
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  tier TEXT NOT NULL,
  midtrans_order_id TEXT UNIQUE,
  midtrans_transaction_id TEXT,
  amount NUMERIC(10,2),
  status TEXT CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'refunded')),
  payment_method TEXT,
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_sub_user ON subscriptions(user_id);
CREATE INDEX idx_sub_status ON subscriptions(status);

-- ============================================================
-- CV ANALYSIS (ATS)
-- ============================================================
CREATE TABLE cv_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  target_position TEXT,
  job_description TEXT,
  cv_text TEXT NOT NULL,
  ats_score INT,
  category_scores JSONB,
  matched_keywords TEXT[],
  missing_keywords TEXT[],
  suggestions JSONB,
  optimized_cv_html TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_cv_user ON cv_analyses(user_id, created_at DESC);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE cv_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users read own documents" ON generated_documents
  FOR SELECT USING (auth.uid() = user_id OR is_shared = true);

CREATE POLICY "Users insert own documents" ON generated_documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin read all profiles" ON profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read templates" ON document_templates
  FOR SELECT USING (is_active = true);

CREATE POLICY "Public read published articles" ON seo_articles
  FOR SELECT USING (status = 'published');

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Increment template usage
CREATE OR REPLACE FUNCTION increment_template_usage(template_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE document_templates
  SET usage_count = usage_count + 1
  WHERE id = template_id;
END;
$$ LANGUAGE plpgsql;

-- Increment user monthly quota
CREATE OR REPLACE FUNCTION increment_user_quota(user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE profiles
  SET monthly_generation_count = monthly_generation_count + 1,
      updated_at = now()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Check user quota
CREATE OR REPLACE FUNCTION check_user_quota(user_id UUID)
RETURNS TABLE(allowed BOOLEAN, remaining INT, tier TEXT) AS $$
DECLARE
  v_tier TEXT;
  v_count INT;
  v_limit INT;
BEGIN
  SELECT subscription_tier, monthly_generation_count
  INTO v_tier, v_count
  FROM profiles WHERE id = user_id;

  v_limit := CASE v_tier
    WHEN 'free' THEN 3
    WHEN 'pro' THEN 999999
    WHEN 'business' THEN 999999
    ELSE 3
  END;

  RETURN QUERY SELECT (v_count < v_limit), (v_limit - v_count), v_tier;
END;
$$ LANGUAGE plpgsql;

-- Trigger for new user profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
