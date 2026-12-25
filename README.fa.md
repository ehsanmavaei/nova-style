# فروشگاه اینترنتی (تک‌مستاجر)

پروژه با Next.js (App Router)، PostgreSQL، Prisma، Redis و BullMQ. هر فروشگاه یک نسخه جدا با همان کد و تنظیمات `.env` و پنل ادمین است.

## پیش‌نیازها

- Node.js 22+
- PostgreSQL 16+
- Redis 7+
- در ویندوز: `npm run services:up` (Postgres/Redis در `.local/`) یا `docker compose up -d postgres redis`.

## راه‌اندازی محلی

1. `cp .env.example .env` — مقادیر **S3_*** (ArvanCloud) و در dev معمولاً `S3_PREFIX=dev/` را پر کنید.
2. `npm install`
3. `npm run services:up && npm run s3:verify && npm run s3:ensure-bucket`
4. اولین بار: `npx prisma migrate deploy && npm run db:seed` (تصاویر seed مستقیم در bucket می‌روند).
5. اگر DB از production است ولی media هنوز نبود: `npm run s3:sync-dev` (کپی از اشیای بدون prefix به `dev/`).
6. `npm run dev` یا `npm run dev:all`

### مهاجرت media از دیسک production به S3

روی یک کپی از پوشه **`storage/` واقعی production** (نه `./storage` محلی با تصاویر regenerate‌شده):

```bash
npm run s3:migrate -- /path/to/production/storage
npm run s3:migrate -- /path/to/production/storage --verify-only
```

`S3_ENDPOINT` باید **فقط endpoint منطقه‌ای** باشد، مثلاً `https://s3.ir-thr-at1.arvanstorage.ir` و نام bucket در `S3_BUCKET` (نه subdomain روی endpoint).

- ویترین: `http://localhost:3000`
- OTP مشتری: `/login` — با `SMS_PROVIDER=dev` کد در کنسول سرور چاپ می‌شود.
- ادمین: `/admin/login` — `ADMIN_PHONE` / `ADMIN_PASSWORD`
- سلامت: `GET /api/health`

## استقرار production

`docker-compose.prod.yml`: **nginx**، **app**، **worker**، **postgres:16**، **redis:7** — حد حافظه برای VPS ۴GB (postgres ۷۶۸M، app ۵۱۲M، worker ۲۵۶M، redis ۱۲۸M، nginx ۶۴M).

**بدون npm/GitHub روی VPS:**

```bash
docker build -t iranian-shop:prod .
docker save iranian-shop:prod | gzip > iranian-shop-prod.tar.gz
# VPS:
gunzip -c iranian-shop-prod.tar.gz | docker load
export SHOP_IMAGE=iranian-shop:prod
docker compose -f docker-compose.prod.yml up -d
```

یا push به **رجیستری آینه** هاست (`docker push registry.example/iranian-shop:prod`). تصاویر پایه `postgres:16-alpine`، `redis:7-alpine`، `nginx:1.27-alpine` را هم آینه یا `docker load` کنید.

`deploy/nginx.conf`: gzip، کش `/fonts` و `/api/media`، هدرهای امنیتی. **HTTPS:** certbot/Let's Encrypt — `listen 443 ssl` و redirect HTTP→HTTPS.

از VPS به Zarinpal و API SMS با `curl -I https://...` تست کنید.

## چک‌لیست production

| تنظیم | |
|-------|---|
| `SESSION_SECRET`, `WEBHOOK_ENCRYPTION_KEY` | مقادیر تصادفی قوی |
| `APP_URL` | دامنه HTTPS عمومی |
| `ZARINPAL_MERCHANT_ID` | مرچنت واقعی (غیر sandbox) |
| `SMS_*` | کلید و قالب واقعی |
| `ADMIN_PASSWORD`, `POSTGRES_PASSWORD` | تغییر از پیش‌فرض |
| Telegram | اختیاری |
| Lighthouse perf | CI Linux — آستانه ۹۰ (`lighthouserc.cjs`) |

## پشتیبان / بازیابی

```bash
./scripts/backup.sh          # RETENTION_DAYS=14 پیش‌فرض
./scripts/restore.sh backups/shop-YYYYMMDD-HHMMSS.sql.gz
```

`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `BACKUP_DIR`.

## فروشگاه مشتری جدید (فقط `.env` + پنل)

1. Deploy جدید با volume جدا.
2. `.env` (دامنه، secrets، Zarinpal، SMS).
3. `docker compose -f docker-compose.prod.yml up -d`
4. `migrate deploy` (+ seed اولیه اگر لازم).
5. پنل: نام، تم، منو، بنر، ارسال، کوپن — **بدون تغییر کد**.

## تست‌ها

```bash
npm run services:up
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

CI (`main`): lint، typecheck، integration، build، `audit:prod`، Playwright، Lighthouse mobile Linux.

## امنیت وابستگی‌ها

`npm run audit:prod` — high/critical در **production** شکست می‌شود. یافته‌های **فقط dev** (Vitest/tinypool، eslint/minimatch): در runtime فروشگاه نیستند؛ با `--omit=dev` حذف می‌شوند چون رفع آن‌ها به major Vitest نیاز دارد.
