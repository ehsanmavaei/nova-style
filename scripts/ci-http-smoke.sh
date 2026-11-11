#!/usr/bin/env bash
# HTTP smoke: /api/health and storefront paths (direct to app or via compose nginx).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

MODE="${CI_HTTP_SMOKE_MODE:-direct}"
BASE_URL="${CI_HTTP_BASE:-http://127.0.0.1:3000}"

fetch() {
  local url="$1"
  if [ "$MODE" = "compose" ]; then
    : "${SMOKE_PROJECT:?}"
    : "${SMOKE_ENV_FILE:?}"
    docker compose -p "$SMOKE_PROJECT" -f "${SMOKE_COMPOSE_FILE:-docker-compose.prod.yml}" \
      --env-file "$SMOKE_ENV_FILE" exec -T nginx wget -q -O- "http://127.0.0.1${url}"
  else
    curl -sf "${BASE_URL}${url}"
  fi
}

echo "ci-http-smoke: health"
body="$(fetch "/api/health")"
echo "$body" | grep -q '"ok":true' || { echo "ci-http-smoke: health not ok"; exit 1; }

expect() {
  local path="$1" needle="$2"
  body="$(fetch "$path")"
  echo "$body" | grep -q "$needle" || { echo "ci-http-smoke: missing $needle in $path"; exit 1; }
  echo "ci-http-smoke: ok $path"
}

expect "/" "نوا"
if [ "$MODE" = "compose" ]; then
  expect "/c/lebas-zanane" "لباس زنانه"
  expect "/p/shomiz-sade-kremi" "شومیز"
fi

echo "ci-http-smoke: passed"
