#!/bin/bash
set -e

# backup.sh — pg_dump daily backup with compression + optional S3 upload
# Crontab: 0 3 * * * cahmales /opt/cahmales/scripts/backup.sh >> /var/log/cahmales/backup.log 2>&1

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/cahmales}"
BACKUP_FILE="$BACKUP_DIR/cahmales_${TIMESTAMP}.sql.gz"
S3_BUCKET="${BACKUP_S3_BUCKET:-s3://backup-cahmales/cahmales/}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5433}"
DB_NAME="${DB_NAME:-cahmales}"
DB_USER="${DB_USER:-cahmales_app}"

echo "=== Cahmales Backup $(date) ==="

# Ensure backup dir exists
mkdir -p "$BACKUP_DIR"

# pg_dump with compression
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  --no-owner --clean --if-exists \
  | gzip > "$BACKUP_FILE"

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "✓ Local backup: $BACKUP_FILE ($SIZE)"

# Upload to S3 via rclone (if available)
if command -v rclone &> /dev/null && [ -n "$S3_BUCKET" ]; then
  rclone copy "$BACKUP_FILE" "$S3_BUCKET" --quiet
  echo "✓ Uploaded to remote: $S3_BUCKET"
fi

# Retention: delete local backups older than RETENTION_DAYS
find "$BACKUP_DIR" -name "cahmales_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
echo "✓ Retention cleanup done (kept last $RETENTION_DAYS days)"

echo "=== Backup completed ==="
