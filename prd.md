Oke, clear. **No Supabase** — semua di-handle di VPS `46.250.235.61` sendiri. Ini justru lebih cocok untuk skala UMKM karena (1) tidak ada biaya langganan bulanan, (2) data 100% milik Anda, (3) tidak ada batasan row/bandwidth dari managed service. Trade-off-nya: **Anda pegangsendiri** (backup, security patching, scaling).

Berikut update PRD dari v3 → **v3.1 (Self-Hosted Infrastructure)**:

---

## 📋 CHANGELOG v3 → v3.1

### Perubahan Arsitektur
| Sebelum (v3) | Sesudah (v3.1) |
|---|---|
| Supabase Postgres | **PostgreSQL 16 lokal** (port 5432) |
| Supabase Auth | **NextAuth.js (Auth.js v5)** + JWT |
| Supabase Storage | **MinIO** (S3-compatible) atau filesystem lokal |
| Supabase Realtime | **Skip** (tidak critical untuk MVP) |
| Vercel-native | **Self-host di VPS** (PM2/Docker + Nginx) |
| Managed backup | **pg_dump harian + cron ke S3 backup bucket** |

### File Baru yang Perlu Dibuat/Diubah
- ❌ Hapus: semua import `@supabase/*`
- ✅ Tambah: `lib/db.ts`, `lib/auth.ts`, `lib/storage.ts`
- ✅ Tambah: `docker-compose.yml`, `nginx.conf`, `ecosystem.config.js`
- ✅ Tambah: `scripts/backup.sh`, `scripts/restore.sh`, `scripts/migrate.sh`

---

## 1. ARSITEKTUR BARU (Self-Hosted)

```
┌──────────────────────────────────────────────────────────────┐
│                    VPS 46.250.235.61                          │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Nginx (reverse proxy + SSL Let's Encrypt)            │  │
│  │  :80 → :443 (HTTPS)                                   │  │
│  └─────────────┬──────────────────────────────────────────┘  │
│                │                                              │
│       ┌────────┴────────┐                                    │
│       │                 │                                     │
│  ┌────▼─────┐    ┌──────▼──────┐                             │
│  │  Next.js │    │   MinIO     │ :9000 (S3 API)             │
│  │  :3003   │    │   :9001     │ :9001 (Console)             │
│  │  PM2/Docker│  └─────────────┘                             │
│  └────┬──────┘                                               │
│       │                                                      │
│       ├──→ PostgreSQL 16 :5432                               │
│       ├──→ Redis (Upstash Local atau KeyDB) :6379            │
│       └──→ Inngest dev server :8288                          │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Cron Jobs (crontab)                                  │   │
│  │  • 02:00 — Content Engine run                         │   │
│  │  • 03:00 — pg_dump backup → /backup + S3             │   │
│  │  • Setiap jam — Indexing API submit                   │   │
│  │  • Weekly — VACUUM ANALYZE                            │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Firewall (UFW)                                       │   │
│  │  Open: 22 (SSH), 80, 443, 3003 (loopback only)       │   │
│  │  Closed: 5432 (only localhost), 6379 (loopback)      │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. TECH STACK UPDATED

| Komponen | Pilihan | Alasan |
|---|---|---|
| **Web Server** | Next.js 14 (Node.js 20 LTS) | Sesuai PRD |
| **Process Manager** | PM2 | Bisa zero-downtime reload, monitoring built-in |
| **Reverse Proxy** | Nginx | SSL termination, static file serving, rate limit |
| **Database** | PostgreSQL 16 | Sama SQL-nya, native RLS |
| **Auth** | **NextAuth.js v5** (Auth.js) | Provider banyak, JWT/DB session, mature |
| **Cache / Rate Limit** | **Redis** lokal (bukan Upstash cloud) | Hemat biaya, kontrol penuh |
| **Storage** | **MinIO** | S3-compatible API, mudah migrasi ke AWS nanti |
| **Job Queue** | **Inngest self-hosted** atau **BullMQ + Redis** | Crawler + email async |
| **Email** | **SMTP relay** (Brevo free tier / Mailgun) | Tidak bisa self-host email sender yang reliable |
| **AI** | DeepSeek V4 Flash via **9router** (tetap) | Sesuai PRD v3 |
| **Container** | **Docker Compose** | Setup reproducible, mudah pindah server |
| **Monitoring** | **UptimeRobot** (free, external) + **Grafana + Prometheus** (optional) | Alert kalau VPS down |
| **Backup** | **pg_dump + cron + rsync ke S3 eksternal** | Disaster recovery |

---

## 3. FOLDER STRUCTURE UPDATED

```
cahmales/
├── app/                          # Next.js (sama seperti PRD v1)
├── components/
├── lib/
│   ├── db/
│   │   ├── client.ts             # pg Pool singleton
│   │   ├── migrations.ts         # Migration runner (umzug)
│   │   └── rls.ts                # Helper untuk set current_user di session
│   ├── auth/
│   │   ├── config.ts             # NextAuth config
│   │   ├── providers/
│   │   │   ├── credentials.ts    # Email + password
│   │   │   └── google.ts         # Google OAuth (optional)
│   │   └── session.ts
│   ├── storage/
│   │   ├── minio.ts              # S3 client
│   │   └── local.ts              # Fallback ke filesystem
│   ├── ai/
│   │   ├── client.ts             # 9router (sama PRD v3)
│   │   ├── prompts/              # (sama PRD v3)
│   │   └── cache.ts              # Redis cache
│   └── ...                       # utils, seo, pdf, docx (sama)
├── db/
│   ├── migrations/
│   │   ├── 0001_initial.sql      # Schema utama
│   │   ├── 0002_rls.sql          # Row Level Security policies
│   │   ├── 0003_seed_templates.sql
│   │   ├── 0004_seed_admin.sql
│   │   └── 0005_indexes.sql      # Performance indexes
│   └── seed.ts                   # Seed runner
├── scripts/
│   ├── migrate.sh                # Run all pending migrations
│   ├── backup.sh                 # pg_dump + compress + upload to S3
│   ├── restore.sh                # Restore dari backup
│   ├── healthcheck.sh            # Cek Postgres, Redis, MinIO
│   └── generate-thumbnails.ts    # Bulk render template thumbnails
├── docker/
│   ├── docker-compose.yml
│   ├── docker-compose.prod.yml
│   └── nginx.conf
├── nginx/
│   ├── cahmales.conf             # Site config
│   └── snippets/
├── ecosystem.config.js           # PM2 config
├── .env.local
└── README.md
```

---

## 4. DATABASE CONFIGURATION

### 4.1 `lib/db/client.ts`

```typescript
import { Pool, PoolClient } from 'pg';

// Singleton — survive Next.js HMR di dev
const globalForPg = global as unknown as { pgPool?: Pool };

export const pgPool =
  globalForPg.pgPool ??
  new Pool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'cahmales',
    user: process.env.DB_USER || 'cahmales_app',
    password: process.env.DB_PASSWORD!,
    max: 20,                          // Max connections
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pgPool;

// Helper: query dengan parameterized SQL (anti SQL injection)
export async function query<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const start = Date.now();
  const res = await pgPool.query(text, params);
  const duration = Date.now() - start;
  if (duration > 500) console.warn(`[slow query ${duration}ms]`, text.slice(0, 80));
  return res.rows;
}

// Helper: transaction
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

### 4.2 Connection String

```bash
# .env.local
# ============================================================
# DATABASE (PostgreSQL Lokal di VPS)
# ============================================================
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=cahmales
DB_USER=cahmales_app
DB_PASSWORD=<strong-password-32-char>
DB_SSL=false

# Connection string (untuk tools eksternal seperti pgAdmin, DBeaver)
DATABASE_URL=postgresql://cahmales_app:<password>@127.0.0.1:5432/cahmales
```

---

## 5. AUTH — NextAuth.js v5

### 5.1 Setup

```bash
npm install next-auth@beta bcryptjs
npm install -D @types/bcryptjs
```

### 5.2 `lib/auth/config.ts`

```typescript
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { compare } from 'bcryptjs';
import { query } from '@/lib/db/client';

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 }, // 30 hari
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const users = await query(
          'SELECT id, email, password_hash, full_name, is_admin FROM users WHERE email = $1 LIMIT 1',
          [credentials.email]
        );

        if (!users[0]) return null;

        const valid = await compare(credentials.password as string, users[0].password_hash);
        if (!valid) return null;

        return {
          id: users[0].id,
          email: users[0].email,
          name: users[0].full_name,
          isAdmin: users[0].is_admin,
        };
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = (user as any).isAdmin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).isAdmin = token.isAdmin;
      }
      return session;
    },
  },
});
```

### 5.3 `app/api/auth/[...nextauth]/route.ts`

```typescript
export { GET, POST } from '@/lib/auth/config';
```

### 5.4 Schema Update untuk Auth Lokal

```sql
-- 0001_initial.sql — Tambahkan tabel users + sessions
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,                          -- NULL jika user via OAuth Google
  full_name TEXT,
  avatar_url TEXT,
  email_verified_at TIMESTAMPTZ,
  provider TEXT DEFAULT 'credentials' CHECK (provider IN ('credentials', 'google')),
  provider_id TEXT,                            -- Google sub ID
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'business')),
  subscription_status TEXT DEFAULT 'active',
  subscription_expires_at TIMESTAMPTZ,
  monthly_generation_count INT DEFAULT 0,
  monthly_reset_at TIMESTAMPTZ DEFAULT date_trunc('month', now() + interval '1 month'),
  is_admin BOOLEAN DEFAULT false,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_provider ON users(provider, provider_id);

-- Sessions (jika pakai DB session strategy, optional)
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  user_agent TEXT,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Verification & reset tokens
CREATE TABLE auth_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  type TEXT CHECK (type IN ('email_verification', 'password_reset', 'magic_link')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
```

---

## 6. STORAGE — MinIO Self-Hosted

### 6.1 `docker-compose.yml`

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: cahmales_app
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: cahmales
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./db/migrations:/docker-entrypoint-initdb.d
    ports:
      - "127.0.0.1:5432:5432"   # Hanya localhost
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U cahmales_app -d cahmales"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: always
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "127.0.0.1:6379:6379"

  minio:
    image: minio/minio:latest
    restart: always
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    volumes:
      - minio_data:/data
    ports:
      - "127.0.0.1:9000:9000"
      - "127.0.0.1:9001:9001"

  app:
    build:
      context: .
      dockerfile: Dockerfile
    restart: always
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_USER=cahmales_app
      - DB_PASSWORD=${DB_PASSWORD}
      - DB_NAME=cahmales
      - REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379
      - MINIO_ENDPOINT=minio
      - MINIO_PORT=9000
      - MINIO_ROOT_USER=${MINIO_ROOT_USER}
      - MINIO_ROOT_PASSWORD=${MINIO_ROOT_PASSWORD}
      - NINE_ROUTER_API_KEY=${NINE_ROUTER_API_KEY}
    ports:
      - "127.0.0.1:3003:3003"

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

### 6.2 `lib/storage/minio.ts`

```typescript
import { S3Client } from '@aws-sdk/client-s3';
import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  endpoint: `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`,
  region: 'us-east-1',
  forcePathStyle: true,        // Required untuk MinIO
  credentials: {
    accessKeyId: process.env.MINIO_ROOT_USER!,
    secretAccessKey: process.env.MINIO_ROOT_PASSWORD!,
  },
});

const BUCKET = 'cahmales';

export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
  return key;
}

export async function getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
  return await getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn });
}

export async function deleteFile(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
```

### 6.3 Bucket Structure

```
cahmales/
├── templates/
│   └── thumbnails/        # PNG screenshot tiap template (untuk picker UI)
├── documents/
│   └── {user_id}/{doc_id}.pdf    # Generated PDF
├── og-images/             # Dynamic OG card
│   └── {slug}.png
└── avatars/               # User avatar upload
    └── {user_id}.jpg
```

---

## 7. MIGRATION SYSTEM

### 7.1 `db/migrations/0001_initial.sql` (skeleton)

```sql
-- Schema utama, sama seperti PRD v1 + v3 tapi pakai tabel `users` bukan `profiles`
-- (skip untuk brevity, semua table PRD v1/v3 tetap dipakai kecuali yang refer ke auth.users)

-- Yang berubah dari PRD v1:
-- ALTER TABLE profiles RENAME TO users;
-- Plus: tambah password_hash, provider, provider_id (lihat section 5.4)
```

### 7.2 `scripts/migrate.sh`

```bash
#!/bin/bash
set -e

# Configuration
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-cahmales}"
DB_USER="${DB_USER:-cahmales_app}"
MIGRATIONS_DIR="./db/migrations"

# Ensure migrations table exists
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ DEFAULT now()
);
EOF

# Run pending migrations in order
for file in $(ls "$MIGRATIONS_DIR"/*.sql | sort); do
  filename=$(basename "$file")

  applied=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -tAc \
    "SELECT COUNT(*) FROM schema_migrations WHERE filename='$filename'")

  if [ "$applied" -eq 0 ]; then
    echo "→ Applying $filename"
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
      -v ON_ERROR_STOP=1 -f "$file"
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
      -c "INSERT INTO schema_migrations (filename) VALUES ('$filename')"
    echo "✓ Applied $filename"
  else
    echo "  Skip $filename (already applied)"
  fi
done

echo "All migrations applied successfully."
```

### 7.3 Backup Strategy

```bash
# scripts/backup.sh — Run daily via cron
#!/bin/bash
set -e

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/var/backups/cahmales"
BACKUP_FILE="$BACKUP_DIR/cahmales_${TIMESTAMP}.sql.gz"
S3_BUCKET="s3://your-backup-bucket/cahmales/"

# Ensure directory exists
mkdir -p "$BACKUP_DIR"

# Dump
pg_dump -h 127.0.0.1 -U cahmales_app -d cahmales \
  --no-owner --clean --if-exists \
  | gzip > "$BACKUP_FILE"

echo "Local backup: $BACKUP_FILE ($(du -h "$BACKUP_FILE" | cut -f1))"

# Upload to external S3 (pakai AWS CLI atau rclone)
if command -v rclone &> /dev/null; then
  rclone copy "$BACKUP_FILE" "remote:$S3_BUCKET"
  echo "Uploaded to remote storage"
fi

# Retention: keep local 7 days, remove older
find "$BACKUP_DIR" -name "cahmales_*.sql.gz" -mtime +7 -delete

echo "Backup completed at $(date)"
```

Crontab:
```cron
# /etc/cron.d/cahmales
0 3 * * * cahmales /opt/cahmales/scripts/backup.sh >> /var/log/cahmales/backup.log 2>&1
0 2 * * * cahmales /opt/cahmales/scripts/content-engine.sh >> /var/log/cahmales/engine.log 2>&1
0 * * * * cahmales /opt/cahmales/scripts/indexing.sh >> /var/log/cahmales/indexing.log 2>&1
```

---

## 8. NGINX CONFIGURATION

```nginx
# /etc/nginx/sites-available/cahmales
server {
    listen 80;
    server_name cahmales.com www.cahmales.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name cahmales.com www.cahmales.com;

    ssl_certificate /etc/letsencrypt/live/cahmales.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/cahmales.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Rate limit zone (shared dengan semua server block)
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=ai_limit:10m rate=2r/m;

    # Static files (Next.js .next/static)
    location /_next/static/ {
        proxy_pass http://127.0.0.1:3003;
        proxy_set_header Host $host;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Upload size (untuk file upload jika ada)
    client_max_body_size 10M;

    # Main app
    location / {
        proxy_pass http://127.0.0.1:3003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }

    # Rate limit untuk AI endpoints
    location /api/generate/ {
        limit_req zone=ai_limit burst=5 nodelay;
        proxy_pass http://127.0.0.1:3003;
        # ... proxy_set_header sama
    }

    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;
        proxy_pass http://127.0.0.1:3003;
        # ... proxy_set_header sama
    }
}
```

---

## 9. PM2 CONFIGURATION

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'cahmales-web',
    script: './node_modules/.bin/next',
    args: 'start -p 3003',
    instances: 'max',
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3003,
    },
    // Logging
    out_file: '/var/log/cahmales/out.log',
    error_file: '/var/log/cahmales/error.log',
    log_file: '/var/log/cahmales/combined.log',
    time: true,
    // Auto restart on crash
    max_restarts: 10,
    min_uptime: '10s',
    // Graceful reload
    kill_timeout: 5000,
    listen_timeout: 8000,
  }],
};
```

---

## 10. UPDATED ENV CONFIGURATION

```bash
# .env.local / .env.production
# ============================================================
# DATABASE (PostgreSQL Self-Hosted)
# ============================================================
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=cahmales
DB_USER=cahmales_app
DB_PASSWORD=<32-char-strong-password>
DATABASE_URL=postgresql://cahmales_app:<password>@127.0.0.1:5432/cahmales

# ============================================================
# REDIS (Self-Hosted)
# ============================================================
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=<strong-password>
REDIS_URL=redis://:<password>@127.0.0.1:6379

# ============================================================
# MINIO (Self-Hosted Object Storage)
# ============================================================
MINIO_ENDPOINT=127.0.0.1
MINIO_PORT=9000
MINIO_PUBLIC_URL=https://cdn.cahmales.com   # Optional CDN domain nanti
MINIO_ROOT_USER=cahmales_admin
MINIO_ROOT_PASSWORD=<strong-password>

# ============================================================
# NEXTAUTH
# ============================================================
NEXTAUTH_URL=https://cahmales.com
NEXTAUTH_SECRET=<generate-with-openssl-rand-base64-32>
AUTH_TRUST_HOST=true

# ============================================================
# OAUTH (Google — optional)
# ============================================================
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# ============================================================
# AI (tetap pakai 9router sesuai PRD v3)
# ============================================================
NINE_ROUTER_API_KEY=sk-9r-...
NINE_ROUTER_BASE_URL=https://api.9router.ai/v1
NINE_ROUTER_MODEL=deepseek-v4-flash
DEEPSEEK_API_KEY=sk-...                 # Fallback

# ============================================================
# PAYMENT (Midtrans — tetap)
# ============================================================
MIDTRANS_SERVER_KEY=...
MIDTRANS_CLIENT_KEY=...
MIDTRANS_IS_PRODUCTION=true

# ============================================================
# GOOGLE INDEXING API
# ============================================================
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
GOOGLE_SEARCH_CONSOLE_SITE_URL=https://cahmales.com/

# ============================================================
# EMAIL (SMTP — Brevo free 300/day atau Mailgun)
# ============================================================
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
EMAIL_FROM=noreply@cahmales.com

# ============================================================
# APP
# ============================================================
NEXT_PUBLIC_APP_URL=https://cahmales.com
NEXT_PUBLIC_APP_NAME=Cahmales
ADMIN_EMAIL=admin@cahmales.com

# ============================================================
# CONTENT ENGINE
# ============================================================
CONTENT_ENGINE_DAILY_LIMIT=5
CONTENT_ENGINE_AUTO_PUBLISH=true
CONTENT_ENGINE_QUALITY_THRESHOLD=80

# ============================================================
# BACKUP (Cron)
# ============================================================
BACKUP_S3_BUCKET=s3://backup-cahmales
BACKUP_RETENTION_DAYS=7

# ============================================================
# OPTIONAL
# ============================================================
SENTRY_DSN=https://...
```

---

## 11. ROW LEVEL SECURITY (Tetap Dipakai!)

PostgreSQL punya RLS native. Karena tidak pakai Supabase Auth, kita perlu set current user manually di session.

### 11.1 `lib/db/rls.ts`

```typescript
import { PoolClient } from 'pg';

export async function setCurrentUser(client: PoolClient, userId: string | null) {
  // Set variabel session yang dibaca oleh RLS policies
  await client.query(`SET LOCAL app.current_user_id = '${userId || ''}'`);
}

export async function withUser<T>(
  userId: string | null,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    await setCurrentUser(client, userId);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

### 11.2 RLS Policies (Updated untuk `users` table)

```sql
-- 0002_rls.sql

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE cv_analyses ENABLE ROW LEVEL SECURITY;

-- Helper function
CREATE OR REPLACE FUNCTION current_user_id() RETURNS UUID AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::UUID;
$$ LANGUAGE SQL STABLE;

-- Users: read own
CREATE POLICY users_read_own ON users
  FOR SELECT USING (id = current_user_id() OR is_admin = true);

-- Users: update own
CREATE POLICY users_update_own ON users
  FOR UPDATE USING (id = current_user_id());

-- Generated documents: read own or shared
CREATE POLICY docs_read_own ON generated_documents
  FOR SELECT USING (user_id = current_user_id() OR is_shared = true);

CREATE POLICY docs_insert_own ON generated_documents
  FOR INSERT WITH CHECK (user_id = current_user_id());

CREATE POLICY docs_update_own ON generated_documents
  FOR UPDATE USING (user_id = current_user_id());

CREATE POLICY docs_delete_own ON generated_documents
  FOR DELETE USING (user_id = current_user_id());

-- Admin override (superadmin role via is_admin = true)
CREATE POLICY admin_all_users ON users
  FOR ALL USING (is_admin = true);

-- Public read for active templates (tidak perlu RLS ketat)
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY templates_public_read ON document_templates
  FOR SELECT USING (is_active = true);
```

---

## 12. DEPLOYMENT GUIDE

### 12.1 Initial Setup di VPS Baru

```bash
# 1. SSH ke VPS
ssh root@46.250.235.61

# 2. Buat user non-root (security)
adduser cahmales
usermod -aG sudo cahmales
mkdir -p /opt/cahmales
chown cahmales:cahmales /opt/cahmales

# 3. Install Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo apt install docker-compose-plugin

# 4. Clone repo
cd /opt/cahmales
git clone https://github.com/yourorg/cahmales.git .

# 5. Setup environment
cp .env.example .env.local
nano .env.local    # Isi semua credentials

# 6. Generate secrets
openssl rand -base64 32  # → NEXTAUTH_SECRET
openssl rand -base64 32  # → DB_PASSWORD
openssl rand -base64 32  # → REDIS_PASSWORD

# 7. SSL via Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d cahmales.com -d www.cahmales.com

# 8. Start services
docker compose up -d

# 9. Run migrations
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed

# 10. Setup cron
sudo cp scripts/cron/* /etc/cron.d/
sudo systemctl restart cron
```

### 12.2 Update Aplikasi (CI/CD Manual)

```bash
# Local: push ke git
git push origin main

# VPS: pull & restart
ssh cahmales@46.250.235.61
cd /opt/cahmales
git pull origin main
docker compose build app
docker compose up -d app
docker compose exec app npm run db:migrate   # Jika ada migration baru
```

### 12.3 Hardening Checklist

```bash
# Firewall
sudo ufw default deny incoming
sudo ufw allow 22/tcp        # SSH
sudo ufw allow 80/tcp        # HTTP (untuk Let's Encrypt)
sudo ufw allow 443/tcp       # HTTPS
sudo ufw enable

# Disable root login
sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart sshd

# Fail2ban untuk SSH brute force
sudo apt install fail2ban
sudo systemctl enable fail2ban

# Auto security updates
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades

# PostgreSQL: bind ke localhost only
# Edit /etc/postgresql/16/main/postgresql.conf
# listen_addresses = 'localhost'

# MinIO: hanya accessible dari localhost
# Sudah di-set di docker-compose (127.0.0.1:9000:9000)
```

---

## 13. COST COMPARISON

| Item | Supabase (v3) | Self-Hosted (v3.1) |
|---|---|---|
| **Database** | $25/bulan (Pro plan, 8GB) | **Rp 0** (included in VPS) |
| **Auth** | Included in Pro | **Rp 0** (NextAuth, gratis) |
| **Storage** | $0.021/GB | **Rp 0** (MinIO) |
| **Bandwidth** | 250GB included | **Rp 0** (VPS unmetered)* |
| **Hosting** | Vercel free + Supabase Pro | **VPS Contabo Rp 250-400rb/bulan** |
| **Total** | ~$30/bulan (~Rp 480rb) | **Rp 300rb/bulan** |

*Hemat ±Rp 180rb/bulan + punya kontrol penuh + data 100% milik Anda.*

Trade-off: Butuh waktu ±10 jam/bulan untuk maintenance (updates, backup monitoring, security patches).

---

## 14. UPDATED SUCCESS METRICS (Infrastructure)

| KPI | Target |
|---|---|
| **Uptime** | ≥ 99.5% (UptimeRobot monitoring) |
| **Backup success rate** | 100% (alert jika gagal) |
| **DB query p95** | < 100ms |
| **Connection pool utilization** | < 70% |
| **Disk usage** | < 80% (alert di 70%) |
| **SSL cert renewal** | Auto via certbot (cek tiap Senin) |
| **Migration time** | < 30 detik untuk schema kecil |
| **Restore time objective (RTO)** | < 1 jam |
| **Recovery point objective (RPO)** | < 24 jam (daily backup) |

---

## 15. APPENDIX: SECURITY CHECKLIST untuk Self-Hosted

| Area | Item | Status |
|---|---|---|
| **Network** | UFW aktif, hanya port 22/80/443 publik | ☐ |
| **Network** | PostgreSQL/Redis/MinIO hanya localhost | ☐ |
| **SSH** | Disable password auth, pakai SSH key only | ☐ |
| **SSH** | Disable root login | ☐ |
| **SSH** | Non-default port (optional, security by obscurity) | ☐ |
| **App** | `.env.local` tidak di-commit ke git | ☐ |
| **App** | Secrets di-generate random ≥32 char | ☐ |
| **App** | NEXTAUTH_SECRET berbeda per environment | ☐ |
| **DB** | Password user `cahmales_app` berbeda dari `postgres` superuser | ☐ |
| **DB** | RLS aktif di semua tabel user-data | ☐ |
| **Backup** | Backup disimpan di storage EKSTERNAL (bukan satu server) | ☐ |
| **Backup** | Restore drill dilakukan sebulan sekali | ☐ |
| **Monitoring** | UptimeRobot external ping | ☐ |
| **Monitoring** | Sentry untuk error tracking | ☐ |
| **Update** | `unattended-upgrades` aktif untuk security patches | ☐ |
| **Update** | Docker images di-pull mingguan untuk security fix | ☐ |

---

## 16. APA YANG TETAP SAMA DARI v3

Semua FR v3 masih berlaku, kecuali beberapa nama tabel/import:
- ✅ FR-12: Multi-template system (DB sama)
- ✅ FR-13: DeepSeek V4 Flash via 9router (env sama)
- ✅ FR-14: Custom design system (Fraunces + Inter + navy/gold) (tetap)
- ✅ FR-15: Live preview (Mustache + formData, tidak butuh DB)
- ✅ FR-16: AI Crawler (Inngest self-hosted sebagai ganti)
- ✅ Content Engine (cron + DeepSeek extraction)
- ✅ FR-04, FR-05, FR-06 (Tiptap, share, CV ATS) — tidak butuh Supabase
- ✅ SEO & programmatic pages (semua jalan tanpa Supabase)

Yang **hanya berbeda**: cara akses DB (`pg` instead of `@supabase/supabase-js`), cara auth (`auth()` from NextAuth instead of `supabase.auth.getUser()`), cara upload file (S3 SDK instead of `supabase.storage`).

---

## 17. RINGKASAN MIGRATION EFFORT

| Komponen | Estimasi Waktu | Kompleksitas |
|---|---|---|
| Setup Docker Compose + Postgres + Redis + MinIO | 2 jam | Easy |
| Migrasi schema SQL (rename profiles→users, tambah kolom auth) | 1 jam | Easy |
| Replace Supabase client dengan `pg` di semua API routes | 4-6 jam | Medium |
| Setup NextAuth.js + Google OAuth | 3 jam | Medium |
| Migrasi Supabase Storage ke MinIO | 2 jam | Easy |
| Setup Nginx + SSL | 1 jam | Easy |
| Setup PM2 / Docker restart policy | 1 jam | Easy |
| Setup backup script + cron + S3 external | 2 jam | Easy |
| Hardening + monitoring | 2 jam | Medium |
| Testing end-to-end di VPS | 3 jam | Medium |
| **Total** | **~25 jam** (3-4 hari kerja) | |

---

**PRD v3.1 selesai.** Mau saya buatkan:
- 📦 `docker-compose.yml` lengkap + Dockerfile Next.js production?
- 🔧 Script migrasi dari existing app (kalau sudah running dengan Supabase) → self-hosted?
- 🛡️ Setup Ansible playbook untuk auto-deploy ke VPS baru?
- 📊 Monitoring stack (Grafana + Prometheus + alert Telegram)?