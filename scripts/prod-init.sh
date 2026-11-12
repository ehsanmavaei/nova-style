#!/usr/bin/env sh
# Inside production app image: migrate always; seed once unless PROD_FORCE_SEED=1.
set -eu

SEED_MARKER="${PROD_SEED_MARKER:-/app/storage/.prod-seed-applied}"

echo "prod-init: migrate start"
npx prisma migrate deploy
echo "prod-init: migrate done"

should_seed=0
if [ "${PROD_FORCE_SEED:-0}" = "1" ]; then
  should_seed=1
elif [ ! -f "$SEED_MARKER" ] || [ ! -s "$SEED_MARKER" ]; then
  # Empty marker = not seeded yet (deploy may touch the bind-mount file before prod-init).
  should_seed=1
fi

if [ "$should_seed" = "1" ]; then
  if [ ! -f /app/prisma/seed.prod.cjs ]; then
    echo "prod-init: missing /app/prisma/seed.prod.cjs" >&2
    exit 1
  fi
  echo "prod-init: seed start"
  node /app/prisma/seed.prod.cjs
  mkdir -p "$(dirname "$SEED_MARKER")" 2>/dev/null || true
  if printf '%s\n' "seeded" >"$SEED_MARKER" 2>/dev/null; then
    echo "prod-init: seed marker written"
  else
    echo "prod-init: warn: could not write seed marker at $SEED_MARKER (check volume permissions)"
  fi
  echo "prod-init: seed done"
else
  echo "prod-init: seed skipped (marker present)"
fi

echo "prod-init: ok"
