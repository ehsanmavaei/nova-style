#!/usr/bin/env bash
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-shop}"
PGDATABASE="${PGDATABASE:-shop}"
export PGPASSWORD="${PGPASSWORD:-shop}"

OUT="$BACKUP_DIR/shop-${STAMP}.sql.gz"
pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" --no-owner --no-acl | gzip -9 >"$OUT"
echo "backup: $OUT"

find "$BACKUP_DIR" -name 'shop-*.sql.gz' -type f -mtime +"$RETENTION_DAYS" -delete 2>/dev/null || true
