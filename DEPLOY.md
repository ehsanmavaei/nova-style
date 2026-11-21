# Production packaging

This shareable copy keeps the production `Dockerfile`, nginx config, and Compose files.

Automatic GitHub Actions jobs that built or pushed the production image, connected to a server, initialised a server, or issued a certificate were removed, along with helper scripts used only by those jobs.

Local setup is in `README.md`. Quality checks (lint, typecheck, tests, build) remain in `.github/workflows/ci.yml`.

## Database migrations

After updating the app, run `npx prisma migrate deploy`.

Bilingual stores also need the translation and SMS backfill steps in `docs/go-live.md` and `docs/i18n.md`:

- `npm run sync:sms-templates` or `psql "$DATABASE_URL" -f scripts/backfill-sms-templates.sql`
- `npm run check:translations` (must exit 0)
- `npm run check:messages`

Optional bootstrap: `LOCALE_MODE=FA_ONLY|EN_ONLY|BOTH`. See `docs/go-live.md`.
