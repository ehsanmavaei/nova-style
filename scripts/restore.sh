#!/usr/bin/env bash
set -eu

if [ $# -lt 1 ]; then
  echo "usage: $0 <backup.sql.gz>" >&2
  exit 1
fi

FILE="$1"
if [ "${RESTORE_DROP_SCHEMA:-0}" = "1" ]; then
  psql -h "${PGHOST:-127.0.0.1}" -p "${PGPORT:-5432}" -U "${PGUSER:-shop}" -d "${PGDATABASE:-shop}" \
    -v ON_ERROR_STOP=1 -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
fi
PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-shop}"
PGDATABASE="${PGDATABASE:-shop}"
export PGPASSWORD="${PGPASSWORD:-shop}"

gunzip -c "$FILE" | psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" -v ON_ERROR_STOP=1
echo "restore: ok from $FILE"
