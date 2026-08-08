# Cahmales.com

Generator dokumen resmi & surat lamaran kerja berbasis AI untuk pengguna Indonesia. Built with Next.js 14 + Supabase + OpenAI.

**Live:** https://cahmales.com

---

## Fitur

- **9 modul generator**: Surat Lamaran Kerja, CV ATS Optimizer, Surat Keputusan (SK), Surat Keterangan, Surat Izin, Surat Perjanjian, Surat Kuasa, Berita Acara, Surat Tugas.
- **46 template siap pakai** dengan bahasa Indonesia baku sesuai EYD.
- **Export PDF (A4, Times New Roman)** dan **DOCX (editable)**.
- **AI Content Engine**: auto-generate artikel SEO dari 150 keyword long-tail (cron harian).
- **SEO-friendly**: JSON-LD schema (Article, FAQ, HowTo, BreadcrumbList, WebApplication), sitemap.xml, robots.txt.
- **Subscription via Midtrans** (QRIS, VA, e-wallet).
- **Row Level Security** aktif di semua tabel user.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 14 (App Router, Edge Runtime) |
| Database & Auth | Supabase (Postgres + RLS) |
| AI | OpenAI GPT-4o-mini (default), GPT-4o (Pro) |
| Payment | Midtrans Snap |
| Export | @react-pdf/renderer (PDF), docx (Word) |
| SEO Indexing | Google Indexing API |
| Cron | Vercel Cron |
| Hosting | Vercel |

---

## Quick Start

```bash
# 1. Clone & install
git clone <repo>
cd cahmales
npm install

# 2. Setup env
cp .env.example .env.local
# Edit .env.local — isi Supabase URL, OpenAI key, Midtrans keys

# 3. Setup database (Supabase SQL editor)
# Run: supabase/migrations/0001_initial.sql

# 4. Seed data
npm run seed:templates   # upload 46 template ke document_templates
npm run seed:keywords    # upload 150 keyword SEO ke seo_keywords

# 5. Dev
npm run dev              # http://localhost:3000

# 6. Build
npm run build            # production build
npm run typecheck        # typecheck only
```

---

## Struktur Folder

```
cahmales/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                    # Homepage
│   │   ├── generator/[slug]/page.tsx   # 9 generator pages (dynamic)
│   │   ├── blog/page.tsx               # Blog index
│   │   ├── tentang-kami/page.tsx       # About
│   │   ├── pricing/page.tsx            # Pricing
│   │   └── login/page.tsx              # Auth
│   ├── dashboard/page.tsx              # User dashboard
│   ├── admin/                          # Admin panel
│   ├── api/
│   │   ├── generate/                   # 10 endpoint generate
│   │   ├── export/{pdf,docx}/          # Export
│   │   ├── admin/                      # Content engine + analytics
│   │   └── webhooks/midtrans/          # Payment webhook
│   ├── sitemap.ts                      # Auto-generated XML
│   ├── robots.ts
│   └── layout.tsx
├── components/
│   ├── Header.tsx, Footer.tsx, JsonLd.tsx, GeneratorForm.tsx
├── lib/
│   ├── supabase/{server,client,admin}.ts
│   ├── ai/
│   │   ├── openai.ts                   # GPT client + helper
│   │   ├── prompts/                    # 9 modul + content engine + programmatic
│   │   └── templates/                  # 46 template JSON + registry
│   ├── seo/{indexing,schema,programmatic}.ts
│   ├── midtrans/client.ts              # Signature verify
│   ├── config/{index,pricing}.ts
│   └── utils/{cn,quota}.ts
├── scripts/
│   ├── gen-templates.ts                # Generate 43 template JSON otomatis
│   ├── seed-keywords.ts                # Upload 150 keyword ke Supabase
│   ├── seed-templates.ts               # Upload 46 template ke Supabase
│   └── trigger-engine.ts               # Trigger content engine manually
├── supabase/migrations/0001_initial.sql
├── package.json
├── tsconfig.json, next.config.js, tailwind.config.ts
├── vercel.json                         # Cron config
└── .env.example
```

---

## API Reference

### Generate Document
```
POST /api/generate/surat-lamaran
POST /api/generate/cv-ats
POST /api/generate/surat-keputusan
POST /api/generate/surat-keterangan
POST /api/generate/surat-izin
POST /api/generate/surat-perjanjian
POST /api/generate/surat-kuasa
POST /api/generate/berita-acara
POST /api/generate/surat-tugas
```

### Export
```
POST /api/export/pdf    body: { html, filename }
POST /api/export/docx   body: { html, filename }
```

### Admin (protected by Authorization: Bearer ${CRON_SECRET})
```
POST /api/admin/content-engine/generate?limit=5
POST /api/admin/content-engine/indexing
POST /api/admin/subscriptions/check-expired
GET  /api/admin/analytics
GET  /api/admin/keywords
GET  /api/admin/templates
```

### Webhooks
```
POST /api/webhooks/midtrans    # Midtrans payment notification
```

---

## Cron (Vercel)

`vercel.json`:
- **02:00 WIB daily**: content engine generate 5 artikel
- **Every 6 hours**: re-submit published articles to Google Indexing API
- **00:00 daily**: check & expire subscriptions

Manual trigger:
```bash
npm run trigger:engine 5
```

---

## Environment Variables

Lihat `.env.example`. Wajib:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`
- `CRON_SECRET` (random 32-byte string untuk protect admin endpoint)

Opsional:
- `GOOGLE_SERVICE_ACCOUNT_JSON` (untuk Indexing API)
- `RESEND_API_KEY` (untuk email verification)
- `SENTRY_DSN`

---

## Pricing Tiers

| Tier | Price | Features |
|---|---|---|
| Free | Rp 0 | 3 generate/bulan, watermark, PDF only |
| Pro | Rp 49.000/bln | Unlimited, tanpa watermark, PDF + DOCX, custom logo |
| Business | Rp 199.000/bln | API access, bulk generate, custom branding, webhook |

---

## Deployment

### Vercel (recommended)
```bash
# 1. Push ke GitHub
git init && git add . && git commit -m "Initial commit"
gh repo create cahmales --public --source=. --push

# 2. Import ke Vercel
vercel --prod

# 3. Setup env di Vercel dashboard (copy dari .env.local)

# 4. Apply database migration di Supabase SQL editor
# Run: supabase/migrations/0001_initial.sql

# 5. Seed
vercel env pull  # download .env.local
npm run seed:templates
npm run seed:keywords
```

### Self-hosted
```bash
npm run build
npm start
```

---

## Roadmap

- [x] MVP: 9 modul + auth + payment (PRD section 15)
- [ ] Mobile app (React Native)
- [ ] API access untuk Business tier
- [ ] Outreach backlink + guest post
- [ ] Integrasi JDIH Kemenkumham untuk validasi template

---

## License

Proprietary © 2026 Cahmales. All rights reserved.
