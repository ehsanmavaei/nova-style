# Nova Style — go-live (FA / EN / single-language)

## Provision a new store (one step)

Set `LOCALE_MODE` on first bootstrap (`npm run db:seed` / deploy seed):

| `LOCALE_MODE` | Result |
|---------------|--------|
| *(unset)* or `BOTH` | Bilingual storefront (`/fa` + `/en`), existing behavior |
| `FA_ONLY` | Farsi-only URLs and admin; English data kept but hidden |
| `EN_ONLY` | English-only; starter CMS/SMS/catalog seeds in EN |

Also set `STORE_NAME` in the target language. Example English-only:

```bash
LOCALE_MODE=EN_ONLY STORE_NAME="Nova Style" ADMIN_PHONE=... ADMIN_PASSWORD=... npm run db:seed
```

Switch later in **Admin → Settings → Localization** (Farsi only / English only / Both). No data is deleted when switching.

## Deploy order

1. Backup: `pg_dump` production Postgres.
2. Deploy app image / pull `main`.
3. `npx prisma migrate deploy`
4. `psql "$DATABASE_URL" -f scripts/backfill-sms-templates.sql` **or** `npm run sync:sms-templates`
5. `npm run check:translations` (must exit **0**)
6. `npm run check:messages`
7. Restart app + worker; verify `/api/health` → **200**
8. Smoke: `/fa`, `/en`, login OTP, admin login, one checkout on staging copy.

## Rollback

1. Set `SHOP_IMAGE` to `.deploy-prev-image` on the host.
2. `docker compose -f docker-compose.prod.yml up -d --remove-orphans`
3. If migrations were destructive (not expected for Phases 6–9), restore DB from pre-migration backup.

## Owner manual QA checklist

- [ ] **Settings → Localization**: language mode (single vs both) and default locale when bilingual
- [ ] SMS templates **FA + EN** (`/admin/settings/sms`)
- [ ] One product with full EN translation visible on `/en/p/...`
- [ ] Checkout shipping labels match selected language
- [ ] OTP SMS in FA and EN (test numbers)
- [ ] Zarinpal test payment success + failure pages (both locales)
- [ ] Invoice / packing slip print (FA + EN order)

## Translating the real catalog

1. **Dashboard** — “Products missing English” (admin homepage card).
2. **CSV export** — include optional EN columns; translate offline.
3. **Re-import** — use Products → Import with EN columns filled.
4. **In-app** — edit each product with **FA | EN** tabs (`LocalizedFields`); FA required, EN optional.

SMS and transactional emails follow **order/request locale**, not admin locale.

## Adding a third language later

1. Extend `ShopLocale` enum + `LOCALES` in `src/i18n/config`.
2. Add `messages/<locale>.json` (run `check:messages` parity).
3. Add translation tables / columns per entity (same pattern as `*Translation`).
4. Update middleware locale prefix rules if needed.
5. Seed/bootstrap idempotent `sync:*` scripts for the new locale row.