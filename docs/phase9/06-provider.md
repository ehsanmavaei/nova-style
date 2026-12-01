# Phase 9 — SMS provider notes

- **Current implementation:** `SMS_PROVIDER` defaults to `dev` (`src/server/sms/dev-log.ts`). All outbound SMS uses `sendText` with a UTF-8 string body (OTP included after template render).
- **Kavenegar / Melipayamak:** Environment variables are referenced in integration status only; no production adapters ship in this repo. When adding a provider, pass the rendered body as UTF-8; enable the vendor’s Unicode/UCS-2 flag for Persian text.
- **No routing rule:** English vs Farsi is decided by template locale, not by the recipient’s country code.