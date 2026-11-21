# GitHub Actions job audit (`.github/workflows/ci.yml`)

| Job | `npm ci` | Job `NODE_ENV` | Postgres/Redis | `.env` / secrets |
|-----|----------|----------------|----------------|------------------|
| `lockfile-check` | dry-run, `--ignore-scripts` | unset | no | workflow env vars only |
| `quality` | full `npm ci` + cache | unset | service containers | workflow env (DB, Redis, etc.) |

The quality job runs lint, `check:messages`, typecheck, tests, and build.

Manual e2e and Lighthouse live in `.github/workflows/e2e-lighthouse.yml` when that file exists.

**Rules:** never set `NODE_ENV=production` on a job that runs `npm ci` (skips devDependencies for Tailwind/PostCSS build).

**App runtime sequence (runner jobs):** `scripts/ci-runner-app-prep.sh` (env → migrate → seed → verify `NOVA-2402`) → start (`ci-start-app.sh` or LHCI `startServerCommand`) → `ci-wait-health.sh` → tests.
