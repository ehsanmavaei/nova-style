# Phase 10 — edge cases (coverage)

Automated coverage (no new feature work):

| Case | Gate |
|------|------|
| Unprefixed URLs → locale prefix | `e2e/locale-routing.spec.ts` |
| EN chrome without Persian UI text | `e2e/locale-phase3.spec.ts` |
| FA digits / EN Latin digits on prices | `e2e/locale-phase3.spec.ts` |
| OTP locale + admin EN SMS | `e2e/sms-phase9.spec.ts` |
| Cart coupon FA/EN | existing checkout e2e |
| Payment retry 375 | `e2e/payment-retry-375.spec.ts` |
| Mid-checkout locale switch keeps cart | `e2e/phase10-money-locale.spec.ts` |
| Partial EN catalog (fallback) | `check:translations` + unit content merge tests |

Manual owner checks for Persian digit entry in phone/postal fields remain in `docs/go-live.md`.