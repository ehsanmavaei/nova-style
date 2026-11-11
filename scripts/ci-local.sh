#!/usr/bin/env bash
# Reproduce CI app stack on Linux: deps → build → env → migrate → seed → verify → start → health → HTTP smoke.
# GitHub Actions runner jobs call this script (with --skip-npm-ci when deps already installed).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SKIP_NPM_CI=0
SKIP_BUILD=0
SKIP_START=0
WITH_COMPOSE_DEPS=0
HTTP_SMOKE=1
LEAVE_RUNNING=0

usage() {
  echo "Usage: ci-local.sh [--skip-npm-ci] [--skip-build] [--skip-start] [--with-compose-deps] [--no-http-smoke] [--leave-running]" >&2
}

while [ $# -gt 0 ]; do
  case "$1" in
    --skip-npm-ci) SKIP_NPM_CI=1 ;;
    --skip-build) SKIP_BUILD=1 ;;
    --skip-start) SKIP_START=1 ;;
    --with-compose-deps) WITH_COMPOSE_DEPS=1 ;;
    --no-http-smoke) HTTP_SMOKE=0 ;;
    --leave-running) LEAVE_RUNNING=1 ;;
    -h | --help) usage; exit 0 ;;
    *) echo "unknown arg: $1" >&2; usage; exit 1 ;;
  esac
  shift
done

export DATABASE_URL="${DATABASE_URL:-postgresql://shop:shop@localhost:5432/shop?schema=public}"
export REDIS_URL="${REDIS_URL:-redis://localhost:6379}"
export SESSION_SECRET="${SESSION_SECRET:-ci-throwaway-session-secret-min-32-chars}"
export WEBHOOK_ENCRYPTION_KEY="${WEBHOOK_ENCRYPTION_KEY:-ci-webhook-key-32bytes-long!!!!}"
export ADMIN_PHONE="${ADMIN_PHONE:-09120000000}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-ChangeMe123!}"
export APP_URL="${APP_URL:-http://127.0.0.1:3000}"
export CI="${CI:-1}"

if [ "$WITH_COMPOSE_DEPS" = "1" ]; then
  if ! command -v docker >/dev/null 2>&1; then
    echo "ci-local: docker required for --with-compose-deps" >&2
    exit 1
  fi
  docker compose -f "$ROOT/docker-compose.ci-deps.yml" up -d postgres redis
  deadline=$(( $(date +%s) + 120 ))
  while [ "$(date +%s)" -lt "$deadline" ]; do
    if docker compose -f "$ROOT/docker-compose.ci-deps.yml" exec -T postgres \
      pg_isready -U shop -d shop >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done
  trap 'docker compose -f "'"$ROOT"'/docker-compose.ci-deps.yml" down -v' EXIT
fi

if [ "$SKIP_NPM_CI" = "0" ]; then
  echo "ci-local: npm ci"
  npm ci
  npx prisma generate
fi

if [ "$SKIP_BUILD" = "0" ]; then
  echo "ci-local: build"
  npm run build
  npm run build:seed
fi

bash "$ROOT/scripts/ci-runner-app-prep.sh"

if [ "$SKIP_START" = "0" ]; then
  bash "$ROOT/scripts/ci-start-app.sh"
  bash "$ROOT/scripts/ci-wait-health.sh" "${APP_URL%/}/api/health"
fi

if [ "$HTTP_SMOKE" = "1" ]; then
  export CI_HTTP_SMOKE_MODE=direct
  export CI_HTTP_BASE="${APP_URL}"
  bash "$ROOT/scripts/ci-http-smoke.sh"
fi

if [ "$LEAVE_RUNNING" = "0" ] && [ -f "$ROOT/.ci-app.pid" ]; then
  kill "$(cat "$ROOT/.ci-app.pid")" 2>/dev/null || true
  rm -f "$ROOT/.ci-app.pid"
fi

echo "ci-local: passed"
