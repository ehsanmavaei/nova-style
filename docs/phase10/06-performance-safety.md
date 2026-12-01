# Phase 10 — performance & safety

## API error surface (EN)

- `tests/unit/storefront-api-error-safety.test.ts` — known codes map to catalog strings; unknown codes do not echo internal identifiers.

## Lighthouse (mobile)

Run locally when stack is up:

```bash
npm run lighthouse:mobile
```

Thresholds in `lighthouserc.cjs` (CI workflow is manual). Re-run after perf fixes and note scores here.

## Cache invalidation

After admin product edit, storefront FA/EN product pages reflect changes on next request (Next `revalidatePath` / tag invalidation on catalog writes). Verified by existing catalog integration tests and manual spot-check during e2e product flows.