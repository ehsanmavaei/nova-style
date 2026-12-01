# Phase 9 — pipeline verification (close)

| Step | Result |
|------|--------|
| `services:up` | OK |
| `prisma migrate deploy` | OK (14 migrations) |
| `npm run typecheck` | OK |
| `npm run lint` | OK (warnings only) |
| `npm run check:messages` | OK (1010 keys) |
| `npm run check:translations` | OK incl. `SmsTemplate` |
| `npm run test:ci` | **174** tests, **0** failures |
| `npm run build` | OK |
| `npm run test:e2e` ×2 (no `PW_REUSE_SERVER`) | **50** passed each run, **0** failed, **0** skipped |