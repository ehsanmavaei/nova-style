# Nova Style

Nova Style is an online clothing store with an admin panel. Each deployment is a single-tenant shop: one copy of this code, one database, and one set of environment settings per store. The storefront and admin panel can run in Farsi, English, or both.

Live store: [nova.ehsanmavaei.ir](https://nova.ehsanmavaei.ir/)

[نسخه فارسی](README.fa.md)

## Features

### Shoppers

- Storefront URLs under `/fa` and `/en`, with a language switcher when both languages are enabled
- Browse categories, brands, and product pages with variant selection (for example size and colour), sale prices, and stock-aware add-to-cart
- Search that normalises letter variants and digits, with light typo matching
- Guest cart that merges into the customer cart after login
- Checkout with saved addresses, Iran province and city data, shipping quote, and coupon codes
- Customer login with a one-time code for a mobile number
- Account pages for orders, addresses, wishlist, reviews, and return requests
- Product questions, reviews, back-in-stock requests, and a newsletter signup
- Payment through Zarinpal after the order is placed

### Admin

- Catalog: products, variants, images, categories, brands, attributes, tags, CSV import and export, with optional English fields beside the primary-language fields
- Inventory: on-hand and reserved quantities, adjustments, and a stock log
- Orders: status changes, notes, invoices, packing slips, manual phone orders, refunds, and returns
- Payments list, discounts, shipping methods and zones, sales reports, and an activity log
- Homepage sections, banners, menus, pages, FAQ, review and question moderation, and theme colours
- Localization setting for Farsi only, English only, or both languages
- SMS templates, staff accounts with roles, and outbound webhook endpoints

## Tech stack

| Layer | Choice |
| --- | --- |
| App | Next.js 15.5 (App Router), React 19, TypeScript, next-intl 4.15 |
| Data | PostgreSQL, Prisma 6.19 |
| Cache and queues | Redis, BullMQ 6 |
| Auth | Phone OTP for customers, password login for staff, Argon2id hashes |
| Media | Sharp (WebP variants), S3-compatible object storage, local `./storage` fallback |
| UI | Tailwind CSS 4, Vazirmatn, Inter |
| Tests | Vitest, Playwright |
| Runtime | Node.js 22 (CI and Docker image) |

Locked versions are in [`package-lock.json`](package-lock.json). Environment variable names are in [`.env.example`](.env.example).

## Engineering highlights

**Last-item checkout.** [`src/server/checkout/create-order.ts`](src/server/checkout/create-order.ts) opens a database transaction, locks each variant row with `SELECT … FOR UPDATE`, and increases `reserved` only if enough units remain. Two concurrent checkouts cannot both take the last unit unless the product allows backorder. Unpaid reservations expire after `reservationMinutes` (seed default: 15). Releasing them needs the BullMQ worker. When payment is verified, [`src/server/payments/apply-verified-payment.ts`](src/server/payments/apply-verified-payment.ts) consumes that order's own reservation, so paying for the last held unit still decrements stock. Units reserved by other orders stay unavailable.

**Store languages.** Staff with `settings.manage` choose Farsi only, English only, or both under Settings → Localization ([`src/app/admin/(panel)/settings/localization/page.tsx`](src/app/admin/%28panel%29/settings/localization/page.tsx)). The choice is saved through [`src/app/api/admin/settings/localization/route.ts`](src/app/api/admin/settings/localization/route.ts) as `StoreSettings.localeMode`, and [`src/lib/i18n/clamp-locale.ts`](src/lib/i18n/clamp-locale.ts) applies it on the storefront and in admin. Changing the mode hides the other language and does not delete translations. An English catalog field is shown when that value has been entered; otherwise [`src/server/content/merge-field.ts`](src/server/content/merge-field.ts) falls back to the primary-language value. Details are in [`docs/i18n.md`](docs/i18n.md).

**Signed webhooks with retries.** [`src/server/webhooks/deliver.ts`](src/server/webhooks/deliver.ts) posts JSON to active endpoints and signs the body with HMAC-SHA256 in `X-Webhook-Signature`. Endpoint secrets are stored encrypted. A failed delivery is retried up to five attempts, with delay `min(60s × 2^attempts, 1 hour)`. Delivery runs in the worker. Private and localhost URLs are rejected.

**Staff roles and permissions.** [`src/server/rbac/permissions.ts`](src/server/rbac/permissions.ts) defines permission keys and default sets for `OWNER`, `MANAGER`, `ORDER_HANDLER`, and `CONTENT_EDITOR`. Admin API routes call `requireStaff` with a permission key. Seed writes those defaults into `RolePermission`. The last active owner cannot be demoted or deactivated.

**Background jobs.** [`src/jobs/worker.ts`](src/jobs/worker.ts) runs a BullMQ worker on Redis and registers repeating jobs with `upsertJobScheduler`. It releases expired reservations, cancels stale unpaid orders, scans for low stock, and delivers webhooks. `npm run dev` starts only the web app; reservation release and webhooks need `npm run worker` or `npm run dev:all`.

**Zarinpal payment.** [`src/server/payments/zarinpal.ts`](src/server/payments/zarinpal.ts) converts toman amounts to rial, requests a payment authority, and redirects the shopper to Zarinpal. The callback verifies the payment with the gateway before stock is consumed. `storeSettings.paymentTestMode` chooses sandbox or production endpoints. The seed scripts select the production endpoints, so switch test mode on before trying a payment locally. Refunds in admin are recorded on the order; this code does not call a Zarinpal refund API.

## Architecture

The Next.js app serves the storefront, the admin panel, and the HTTP API. PostgreSQL holds catalog, translations, carts, orders, and sessions. Redis backs OTP rate limits and the BullMQ queue. For a media key whose prefix is allowed by [`src/lib/media-access.ts`](src/lib/media-access.ts), `/api/media` reads the file from `./storage` when it is present, otherwise from S3-compatible storage. Starter-catalog keys begin with `starter/`, which that allowlist rejects, so those image requests return HTTP 400 even when the files are on disk.

```mermaid
flowchart LR
  shopper[Shopper browser]
  staff[Staff browser]
  app[Next.js app]
  db[(PostgreSQL)]
  redis[(Redis)]
  worker[BullMQ worker]
  media[S3 or ./storage]
  pay[Zarinpal]

  shopper --> app
  staff --> app
  app --> db
  app --> redis
  app --> media
  app --> pay
  worker --> redis
  worker --> db
```

## Run locally

You need Node.js 22, PostgreSQL 16, and Redis 7.

1. Copy the example env file and set `SESSION_SECRET` and `WEBHOOK_ENCRYPTION_KEY` to long random values. Keep `SMS_PROVIDER=dev` for local login codes.

   ```bash
   cp .env.example .env
   ```

2. Start PostgreSQL and Redis. The Compose file matches the defaults in `.env.example`:

   ```bash
   docker compose up -d postgres redis
   ```

   On Windows, `npm run services:up` can start portable Postgres and Redis from `.local/`, but those binaries are not in the repository.

3. Install dependencies, apply migrations, and seed. `db:seed` creates the owner from `ADMIN_PHONE` and `ADMIN_PASSWORD`, Iran geo data, default shipping, and placeholder pages. It does not load products. The seed default language mode is both languages, with Farsi as the store default. `LOCALE_MODE=FA_ONLY`, `EN_ONLY`, or `BOTH` can set the mode on first seed.

   ```bash
   npm install
   npx prisma migrate deploy
   npm run db:seed
   ```

4. Optional: load the starter catalog. This seed writes generated images under `./storage` and refuses to run when `NODE_ENV=production`.

   ```bash
   npm run db:seed:starter
   ```

5. Start the web app and worker:

   ```bash
   npm run dev:all
   ```

- Storefront: `http://localhost:3000` redirects to `/fa` or `/en`
- Customer login: `http://localhost:3000/fa/login` or `http://localhost:3000/en/login`. Text messages aren't connected to an SMS provider yet, so the one-time code is printed in the server terminal as `[dev SMS] OTP to …`
- Admin: `http://localhost:3000/admin/login` with `ADMIN_PHONE` and `ADMIN_PASSWORD` from `.env`
- Health: `GET /api/health`

**Object storage.** Admin and review uploads write keys under `products/`, `banners/`, `categories/`, or `reviews/`. Those prefixes are allowed, and `/api/media` can serve them from `./storage` when the file is present. A key that is not on disk needs `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET`, and `S3_REGION`. Use a regional endpoint only, without the bucket name in the host. In development, set `S3_PREFIX` (for example `dev/`) so keys stay isolated. Then you can run `npm run s3:verify` and `npm run s3:ensure-bucket`. The starter seed writes generated images under `./storage/starter/`, but the storefront requests them as `/api/media/starter/...`, and the media route returns HTTP 400 for that prefix.

A guided local tour is in [`TESTING.md`](TESTING.md).

## Tests

Unit and integration tests use Vitest (`tests/unit`, `tests/integration`). Integration tests need PostgreSQL with migrations and seed applied, plus Redis for the queue tests.

```bash
npm run lint
npm run check:messages
npm run typecheck
npm run test:ci
```

`npm run check:messages` checks that the Farsi and English message files have the same keys. `npm run check:translations` checks translation rows in the database. `npm test` runs `npm run services:up` first. On Linux and macOS that helper only waits for services already listening, if you set `SKIP_LOCAL_SERVICES=1` or `CI=1`. Otherwise it expects the Windows binaries under `.local/`.

Playwright covers mobile storefront and admin flows (`npm run test:e2e`). Lighthouse mobile checks are `npm run lighthouse:mobile`. On `main`, GitHub Actions runs lockfile check, production dependency audit, migrate and seed, lint, message parity, typecheck, Vitest, and production builds. Playwright and Lighthouse run only from the manual workflow in [`.github/workflows/e2e-lighthouse.yml`](.github/workflows/e2e-lighthouse.yml).

## Production

The repository includes a `Dockerfile`, a production Compose file and nginx config. See [`DEPLOY.md`](DEPLOY.md) and [`docs/go-live.md`](docs/go-live.md).

## Author

Built by Ehsan Mavaei: [portfolio](https://ehsanmavaei.ir/en/), [GitHub](https://github.com/ehsanmavaei)
