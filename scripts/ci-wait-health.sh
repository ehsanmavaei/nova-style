#!/usr/bin/env bash
set -euo pipefail

URL="${1:-http://127.0.0.1:3000/api/health}"
TIMEOUT_SECS="${CI_HEALTH_TIMEOUT:-180}"
deadline=$(( $(date +%s) + TIMEOUT_SECS ))

while [ "$(date +%s)" -lt "$deadline" ]; do
  if body="$(curl -sf "$URL" 2>/dev/null)" && echo "$body" | grep -q '"ok":true'; then
    echo "health ok: $URL"
    exit 0
  fi
  sleep 2
done

echo "health timeout: $URL" >&2
exit 1
