# Phase 10 — EN language sweep (fixes)

## Bugs found and fixed

| Area | Issue | Fix |
|------|--------|-----|
| Checkout shipping | FA `ShippingMethod.name` on `/en/checkout` | Localize in `quoteShippingForCart` via `localizedShippingMethodName` |
| Account order timeline | Persian system notes on `/en/account/orders/*` | Stable note codes + `localizeOrderTimelineNote` |
| Admin inventory log | Persian auto stock notes | Codes (`order_sale`, …) + `localizeStockLogNote` |
| Admin order history | Raw Persian note codes | Same timeline helper in `OrderDetailPanel` |
| Category icon picker | Hardcoded Persian `<option>` labels | `labelKey` + `catalog.categories.iconOptions.*` |
| Product duplicate | `(کپی)` suffix in admin | `catalog.products.duplicate` via `t()` |
| `[locale]/error.tsx` | First paint used FA `t()` before bind | Bind i18n in `useMemo` like `global-error.tsx` |
| SMS admin EN preview | Empty EN tab showed FA body | `admin.sms.enPreviewPlaceholder` |

## Allowed FA on EN (by design)

- Product/category/menu **content** with missing EN rows (per-field FA fallback).
- Customer **staff notes**, custom order status notes, legacy DB strings.
- SMS bodies sent to phones (channel content).

## Automated gates

- `e2e/locale-phase3.spec.ts` — EN chrome paths
- `e2e/admin-locale-phase4.spec.ts` — EN admin sidebar
- `tests/unit/no-persian-literals.test.ts` — source scan