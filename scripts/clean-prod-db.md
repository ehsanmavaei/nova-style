# Production database cleanup (manual)

**Do not run against production until you have a verified backup and a maintenance window.**

This repo does not auto-run these steps. Use them when recycling an existing shop database for a new customer while keeping bootstrap data (admin, permissions, geo, store settings shell).

## 1. Backup

```bash
pg_dump -Fc -h YOUR_HOST -U YOUR_USER -d YOUR_DB -f "shop-backup-$(date +%Y%m%d-%H%M).dump"
```

Verify the file size and (optionally) restore to a scratch database before touching production.

## 2. SQL cleanup

Set connection (example):

```bash
export PGHOST=...
export PGUSER=...
export PGDATABASE=...
psql -f scripts/clean-prod-db.sql
```

What is **kept**:

- `Permission`, `RolePermission`
- `StoreSettings` where `id = 1`
- `SmsTemplate`
- `Province`, `City`
- `HomepageSection`
- `StaffUser` where `role = 'OWNER'`

What is **removed**: orders, customers, carts, reviews, webhooks, non-owner staff, shipping configuration, discounts, and **entire catalog/content** (products, categories, menus, pages, banners, FAQs).

After SQL cleanup:

```bash
# Bootstrap only (safe, idempotent)
npm run db:seed

# Optional starter catalog on dev/staging only (blocked on production guard)
npm run db:seed:starter
```

On production, only run `db:seed` (bundled as `seed.prod.cjs` on deploy). Add catalog through admin or a customer-specific import.

## 3. Orphan storage audit

List objects not referenced by any DB row:

```bash
npm run storage:audit-orphans
```

Delete orphans only after review:

```bash
npm run storage:audit-orphans -- --confirm
```

## 4. Environment guards

Configure in `.env` / server env:

| Variable | Purpose |
|----------|---------|
| `PROD_DB_HOSTS` | Comma-separated hostnames that must never receive destructive scripts |
| `PROD_DB_NAMES` | Comma-separated database names to block |
| `ALLOW_DESTRUCTIVE_DB=1` | Override guard (automation only; still avoid on real prod) |

Destructive tools: `scripts/reset-dev-db.ts`, `prisma/seed-demo-nova.ts`, `storage:audit-orphans --confirm`.