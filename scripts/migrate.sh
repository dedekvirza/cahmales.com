#!/bin/bash
set -e

# Load env vars
set -a && [ -f .env.local ] && . .env.local && set +a

# Configuration
# Usage: ./scripts/migrate.sh

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5433}"
DB_NAME="${DB_NAME:-cahmales}"
DB_USER="${DB_USER:-cahmales_app}"
MIGRATIONS_DIR="./db/migrations"

PGPASSWORD="$DB_PASSWORD" && export PGPASSWORD

echo "=== Cahmales Migration Runner ==="
echo "Host: $DB_HOST:$DB_PORT | DB: $DB_NAME | User: $DB_USER"

# Ensure migrations tracking table exists
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<'EOF'
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ DEFAULT now()
);
EOF
echo "✓ schema_migrations table ready"

# Run pending migrations in filename order
for file in $(ls "$MIGRATIONS_DIR"/*.sql 2>/dev/null | sort); do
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

echo "=== All migrations applied successfully ==="
