# Phase 10 — RTL/LTR visual QA

Existing Playwright coverage captures key breakpoints:

| Spec | Viewports | Pages |
|------|-----------|--------|
| `e2e/home-visual.spec.ts` | 1440, 375 | Home FA (implicit) + desktop/mobile |
| `e2e/pages-visual.spec.ts` | 375, 1440 | Storefront pages contact sheet |
| `e2e/store-chrome-375.spec.ts` | 375 | Menu, cart drawer |
| `e2e/checkout-375.spec.ts` | 375 | Checkout flow |
| `e2e/account-375.spec.ts` | 375 | Account shell |

## Fixes this phase (layout-related)

| Fix | Rationale |
|-----|-----------|
| Localized shipping labels on checkout | Prevents long FA names breaking EN card layout / alignment |
| `error.tsx` `dir`/`lang` with bound locale | Correct LTR error chrome on `/en/*` |

No carousel or font regressions identified in automated runs. Screenshots land under `e2e/screenshots/` during visual specs.