#!/usr/bin/env bash
# GitHub Actions runner: write .env from job env → migrate → seed → verify demo order.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENV_FILE="${1:-${ROOT}/.env}"

: "${DATABASE_URL:?DATABASE_URL required}"
: "${REDIS_URL:?REDIS_URL required}"
: "${SESSION_SECRET:?SESSION_SECRET required}"
: "${WEBHOOK_ENCRYPTION_KEY:?WEBHOOK_ENCRYPTION_KEY required}"
: "${ADMIN_PHONE:?ADMIN_PHONE required}"
: "${ADMIN_PASSWORD:?ADMIN_PASSWORD required}"

APP_URL="${APP_URL:-http://127.0.0.1:3000}"
STORAGE_PATH="${STORAGE_PATH:-./storage}"

cat >"$ENV_FILE" <<EOF
NODE_ENV=production
APP_URL=${APP_URL}
DATABASE_URL=${DATABASE_URL}
REDIS_URL=${REDIS_URL}
SESSION_SECRET=${SESSION_SECRET}
WEBHOOK_ENCRYPTION_KEY=${WEBHOOK_ENCRYPTION_KEY}
ADMIN_PHONE=${ADMIN_PHONE}
ADMIN_PASSWORD=${ADMIN_PASSWORD}
SMS_PROVIDER=${SMS_PROVIDER:-dev}
PAYMENT_PROVIDER=${PAYMENT_PROVIDER:-zarinpal}
ZARINPAL_MERCHANT_ID=${ZARINPAL_MERCHANT_ID:-00000000-0000-0000-0000-000000000000}
STORAGE_PATH=${STORAGE_PATH}
EOF

export DATABASE_URL REDIS_URL SESSION_SECRET WEBHOOK_ENCRYPTION_KEY
export ADMIN_PHONE ADMIN_PASSWORD NODE_ENV=production

echo "ci-prep: prisma migrate deploy"
npx prisma migrate deploy

echo "ci-prep: db seed"
npm run db:seed

echo "ci-prep: verify seed order NOVA-2402"
npx tsx -e 'import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const order = await prisma.order.findFirst({ where: { number: "NOVA-2402" } });
if (!order) { console.error("ci-prep: missing seed order NOVA-2402"); process.exit(1); }
console.log("ci-prep: seed order NOVA-2402 ok", order.id);
await prisma.$disconnect();'

echo "ci-prep: ok"
