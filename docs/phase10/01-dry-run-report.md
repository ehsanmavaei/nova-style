# Phase 10 — production-like dry run

**Note:** No production `pg_dump` artifact was available in the workspace. The dry-run script simulates a **legacy production** SMS row (FA `{number}` placeholders, missing FA translation), then runs the deploy sequence from DEPLOY.md §9–11.

## Command

```bash
npm run phase10:prod-dry-run
```

## Sequence

1. Snapshot legacy `ORDER_PLACED` body (no translation row).
2. `npx prisma migrate deploy`
3. `npm run sync:sms-templates` (via script)
4. `npm run check:translations`
5. Assert legacy body text unchanged; FA row backfilled.

## Smoke (manual / e2e)

With `npm run start:prod-stack` and Playwright `e2e/phase10-smoke.spec.ts`: home, product, category, search, cart, login OTP, admin login + product list — **FA and EN**.

## Last run (`2026-12-01`)

| Step | ms | ok |
|------|-----|-----|
| legacy_snapshot | (varies) | yes |
| migrate_deploy | ~2–8s | yes |
| sync_sms_templates | ~30 | yes |
| backfill_fa_legacy | ~100 | yes |
| check_translations | ~1550 | yes |
| legacy_body_preserved | 0 | yes (`سفارش {number} ثبت.`) |

Full JSON is printed by `npm run phase10:prod-dry-run`.