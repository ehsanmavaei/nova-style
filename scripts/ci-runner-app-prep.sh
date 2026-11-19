#!/usr/bin/env bash
# Write .env → migrate → seed → verify (shared by CI and ci-local).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENV_FILE="${1:-${ROOT}/.env}"

bash "$ROOT/scripts/ci-write-env.sh" "$ENV_FILE"

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

export DATABASE_URL REDIS_URL SESSION_SECRET WEBHOOK_ENCRYPTION_KEY
export ADMIN_PHONE ADMIN_PASSWORD

echo "ci-prep: prisma migrate deploy"
npx prisma migrate deploy

if [ "${CI_SEED_SKIP_S3_UPLOAD:-}" != "1" ]; then
  echo "ci-prep: s3 bucket"
  npm run s3:ensure-bucket
fi

echo "ci-prep: db seed (bootstrap)"
NODE_ENV=development npm run db:seed

echo "ci-prep: db seed (starter catalog)"
NODE_ENV=development npm run db:seed:starter

echo "ci-prep: verify seed"
node "$ROOT/scripts/ci-verify-seed.mjs"

echo "ci-prep: ok"
