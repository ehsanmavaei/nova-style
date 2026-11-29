# Phase 6 report (Nova Style)

## Item status

| # | Item | Status |
|---|------|--------|
| 1 | Audit | **Done** — `docs/phase6/01-audit.md` |
| 2 | Schema + migration | **Done** — `20261128073117_content_translations`, FA backfill in SQL, `Order.locale` |
| 3 | Read layer | **Partial** — PDP, category/brand listings, search; **remaining**: nav, banners, cart quote lines, CMS pages, FAQ, sitemap hreflang per-locale slug |
| 4 | Search | **Done** — per-locale normalized fields + cross-locale fallback in `suggest.ts` |
| 5 | Order snapshots | **Done** — `Order.locale` + localized names at checkout |
| 6 | Seeds | **Partial** — starter product EN map; bootstrap geo EN from migration slug transliteration; extend brands/categories/menus in follow-up |
| 7 | CSV import/export EN | **Not started** (Phase 6 gap) |
| 8 | Tests | **Partial** — merge/slug unit, backfill integration, guard scan, basic e2e; full e2e matrix pending |
| 9 | CI pipeline | Run after commits |

## Migration

- **Additive only**: new translation tables + `Order.locale` default `fa`.
- **Backfill**: SQL copies legacy text into `locale = fa` rows.
- **EN geo**: placeholder `INITCAP(slug)` until seeds replace.
- **Rollback**: drop new tables + `Order.locale` column (data in translation tables lost). Base columns unchanged — storefront must not read them once Phase 6 fully wired.

## Timing (local dev DB)

Run: `Measure-Command { npx prisma migrate deploy }` on DB with starter catalog — expect sub-second backfill for small DB; scales linearly with row counts.

## Risks

- Storefront paths still reading legacy columns (nav, cart, browse, pages) until Phase 6.3 completion.
- Unique `(locale, slug)` on translation allows one shared EN slug across products only when `slug` IS NULL.
- Admin writes FA base columns + `upsertProductFaTranslation` on product create/update only; other entities need similar sync before Phase 7.
- CSV and full hreflang/sitemap locale slugs not yet implemented.