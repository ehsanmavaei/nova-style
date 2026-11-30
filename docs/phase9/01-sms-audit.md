# Phase 9 — SMS inventory (pre-implementation audit)

| Event / trigger | Template key | Source before Phase 9 | Call site |
|-----------------|--------------|------------------------|-----------|
| Customer OTP login | `OTP` | Hardcoded via `SmsProvider.sendOtp` (seed had unused `OTP` body) | `src/server/auth/otp.ts` |
| Order placed (checkout) | `ORDER_PLACED` | DB `SmsTemplate.body` | `src/server/checkout/create-order.ts` |
| Owner new order alert | `OWNER_NEW_ORDER` | DB template | `src/server/checkout/create-order.ts` |
| Manual phone order placed | `ORDER_PLACED` | DB template | `src/server/orders/manual-phone-order.ts` |
| Payment failed (gateway) | `PAYMENT_FAILED` | DB template | `src/server/payments/handle-zarinpal-callback.ts` |
| Order shipped | `SHIPPED` | DB template | `src/server/orders/order-status.ts` |
| Order delivered | `DELIVERED` | DB template | `src/server/orders/order-status.ts` |
| Back in stock | `BACK_IN_STOCK` | DB template | `src/server/inventory/notify-back-in-stock.ts` |
| Late payment / manual action (owner) | `OWNER_NEEDS_ACTION` | Hardcoded `t("order.manualAction.sms")` via `sendText` | `src/server/payments/apply-verified-payment.ts` |
| Low stock (owner) | `OWNER_LOW_STOCK` | Hardcoded Persian string | `src/server/inventory/low-stock-scan.ts` |
| Order paid SMS | — | Not sent | — |
| Order canceled SMS | — | Not sent | — |
| Returns SMS | — | Not sent | — |
| Discount / marketing SMS | — | Not sent | — |
| Admin telegram alerts | — | Telegram (not SMS) | `order-status.ts`, `create-order.ts` |

Provider: `SMS_PROVIDER` defaults to **dev** (`src/server/sms/dev-log.ts`); Kavenegar/Melipayamak env hints only — no live provider adapter in repo.