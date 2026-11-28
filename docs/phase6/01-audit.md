# Phase 6 — Translatable database content (audit)

**Scope:** Hybrid translation tables; FA source of truth; per-field EN→FA fallback; shared slug + optional locale slug. Admin UI stays FA-only (Phase 7). SmsTemplate excluded (Phase 9).

## User-visible text fields by entity

| Entity | Fields | Notes |
|--------|--------|--------|
| **Product** | `name`, `shortDescription`, `description`, `seoTitle`, `seoDescription`, `normalizedName` | Shared `slug` on base row; optional `slug` on translation |
| **ProductImage** | `alt` | |
| **ProductSpec** | `name`, `value` | Not used on storefront PDP today; included for completeness |
| **Category** | `name`, `description`, `seoTitle`, `seoDescription` | Shared `slug`; optional locale `slug` |
| **Brand** | `name`, `description`, `seoTitle`, `seoDescription` | Shared `slug`; optional locale `slug` |
| **Attribute** | `name` | Variant facet labels |
| **AttributeValue** | `value` | Variant option labels / checkout `variantLabel` |
| **Tag** | `name` | Admin/catalog; no storefront read today |
| **Banner** | `title`, `subtitle`, `ctaLabel` | `link` is URL, not translated |
| **MenuItem** | `label` | `href` is path; `Menu.name` is internal |
| **Page** | `title`, `body`, `seoTitle`, `seoDescription` | Optional locale `slug` |
| **Faq** | `question`, `answer` | |
| **Discount** | `name` | `code` is identifier |
| **ShippingMethod** | `name` | |
| **ShippingZone** | `name` | |
| **StoreSettings** | `storeName`, `address`, `defaultSeoTitle`, `defaultSeoDescription`, `maintenanceMessage` | Singleton row `id=1` |
| **HomepageSection** | `config` (JSON copy keys) | Section type is enum; translatable strings inside `config` |
| **Province** | `name` | EN as transliteration |
| **City** | `name` | EN as transliteration |

## Additional fields reviewed (out of scope / not catalog copy)

| Entity | Fields | Decision |
|--------|--------|----------|
| Customer / StaffUser | names | Account data, not shop content |
| Address | `title`, `recipientName`, `line` | User-entered |
| Review / Question | `title`, `body`, `answer` | UGC |
| Order / OrderNote | notes, reasons | Operational |
| Cart | — | Live references |
| StockLog | `note` | Operational |
| Webhook / ActivityLog | — | Technical |
| **SmsTemplate** | `body` | **Phase 9 — do not touch** |
| ProductVariant | `sku`, `barcode` | Identifiers (`dir=ltr`) |
| NewsletterSubscriber | — | |

## Storefront touchpoints (must use read layer after Phase 6)

- Loaders: `server/storefront/*`, `server/search/*`, `server/cart/*`, `server/checkout/*` (customer paths), `app/sitemap.ts`, storefront pages under `app/[locale]/(storefront)`.
- Admin may continue writing base FA columns; FA translation rows synced on admin catalog writes; storefront does not read base text columns directly.

## Slug & redirect

- Lookup order: locale translation slug → shared base slug → `SlugRedirect`.
- `hreflang` / canonical use locale slug when set.

## Order snapshots (Phase 6)

- Add `Order.locale`.
- Snapshot `productName`, `variantLabel`, `shippingMethodName`, and address province/city names in checkout locale.