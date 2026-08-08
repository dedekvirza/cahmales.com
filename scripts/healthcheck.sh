#!/bin/bash

# healthcheck.sh — Check Postgres, Redis, MinIO, and app health
# Usage: ./scripts/healthcheck.sh

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5433}"
DB_NAME="${DB_NAME:-cahmales}"
DB_USER="${DB_USER:-cahmales_app}"
REDIS_HOST="${REDIS_HOST:-127.0.0.1}"
REDIS_PORT="${REDIS_PORT:-6379}"
REDIS_PASSWORD="${REDIS_PASSWORD:-}"
MINIO_ENDPOINT="${MINIO_ENDPOINT:-127.0.0.1}"
MINIO_PORT="${MINIO_PORT:-9000}"

ERRORS=0

echo "=== Cahmales Health Check $(date) ==="

# 1. PostgreSQL
echo -n "[Postgres] "
if PGPASSWORD="$DB_PASSWORD" pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -q 2>/dev/null; then
  echo "✓ UP"
else
  echo "✗ DOWN"
  ERRORS=$((ERRORS + 1))
fi

# 2. Redis
echo -n "[Redis]    "
if [ -n "$REDIS_PASSWORD" ]; then
  RESP=$(redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" -a "$REDIS_PASSWORD" --no-auth-warning ping 2>/dev/null)
else
  RESP=$(redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping 2>/dev/null)
fi
if [ "$RESP" = "PONG" ]; then
  echo "✓ UP"
else
  echo "✗ DOWN"
  ERRORS=$((ERRORS + 1))
fi

# 3. MinIO (S3 health)
echo -n "[MinIO]    "
if curl -sf "http://${MINIO_ENDPOINT}:${MINIO_PORT}/minio/health/live" > /dev/null 2>&1; then
  echo "✓ UP"
else
  echo "✗ DOWN"
  ERRORS=$((ERRORS + 1))
fi

echo ""
if [ "$ERRORS" -eq 0 ]; then
  echo "All services healthy ✓"
  exit 0
else
  echo "$ERRORS service(s) DOWN — manual intervention required"
  exit 1
fi
