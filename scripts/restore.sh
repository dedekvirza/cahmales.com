#!/bin/bash
set -e

# restore.sh — Restore Cahmales DB from a .sql.gz backup
# Usage: ./scripts/restore.sh /path/to/backup/cahmales_20260101_030000.sql.gz

BACKUP_FILE="$1"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.sql.gz>"
  echo "Available backups:"
  ls -lh /var/backups/cahmales/cahmales_*.sql.gz 2>/dev/null || echo "  (no backups found)"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "ERROR: File not found: $BACKUP_FILE"
  exit 1
fi

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5433}"
DB_NAME="${DB_NAME:-cahmales}"
DB_USER="${DB_USER:-cahmales_app}"

echo "=== Cahmales Restore ==="
echo "File: $BACKUP_FILE"
echo "Target: $DB_HOST:$DB_PORT/$DB_NAME"
echo ""

# Confirm before destructive restore
echo -n "⚠️  This will DROP and RECREATE all tables. Continue? [y/N]: "
read -r confirm
if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
  echo "Aborted."
  exit 0
fi

# Restore from gzip
gunzip -c "$BACKUP_FILE" \
  | psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
    -v ON_ERROR_STOP=1

echo "✓ Restore completed successfully"
