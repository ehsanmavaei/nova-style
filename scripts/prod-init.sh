#!/usr/bin/env sh
# Inside the production app image: migrate, then bootstrap.
# Bootstrap only inserts missing rows, so it is safe on every deploy.
set -eu

echo "prod-init: migrate start"
npx prisma migrate deploy
echo "prod-init: migrate done"

if [ ! -f /app/prisma/seed.prod.cjs ]; then
  echo "prod-init: missing /app/prisma/seed.prod.cjs" >&2
  exit 1
fi

echo "prod-init: bootstrap seed start"
node /app/prisma/seed.prod.cjs
echo "prod-init: bootstrap seed done"
echo "prod-init: ok"
