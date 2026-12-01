# Phase 10 — final gate

```bash
npm run services:up
npx prisma migrate deploy
npm run typecheck
npm run lint
npm run test:ci
npm run build
npm run test:e2e   # pass 1
npm run test:e2e   # pass 2
```

Record counts and duration in the Phase 10 completion report (chat / release notes).