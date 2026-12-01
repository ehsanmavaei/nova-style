-- Phase 9: idempotent SMS template keys + FA translations (never overwrites existing text).
-- Safe to re-run on production after migrate deploy. See DEPLOY.md § Phase 9 SMS.

INSERT INTO "SmsTemplate" ("id", "event", "body", "isActive")
SELECT gen_random_uuid(), v.event, v.body, true
FROM (
  VALUES
    ('OTP', 'کد ورود {storeName}: {code}'),
    ('ORDER_PLACED', 'سفارش {orderNumber} ثبت شد. مجموع: {total}. {link}'),
    ('PAYMENT_FAILED', 'پرداخت سفارش {orderNumber} ناموفق بود. {link}'),
    ('SHIPPED', 'سفارش {orderNumber} ارسال شد. رهگیری: {trackingCode}. {link}'),
    ('DELIVERED', 'سفارش {orderNumber} تحویل شد. {link}'),
    ('BACK_IN_STOCK', '{product} موجود شد. {link}'),
    ('OWNER_NEW_ORDER', 'سفارش جدید {orderNumber} — {total}'),
    ('OWNER_LOW_STOCK', 'موجودی کم: {product} ({sku}) — {quantity}'),
    ('OWNER_NEEDS_ACTION', 'سفارش {orderNumber} نیازمند اقدام. {link}')
) AS v(event, body)
WHERE NOT EXISTS (SELECT 1 FROM "SmsTemplate" s WHERE s.event = v.event);

INSERT INTO "SmsTemplateTranslation" ("id", "templateId", "locale", "body")
SELECT gen_random_uuid(), t.id, 'fa', t.body
FROM "SmsTemplate" t
WHERE NOT EXISTS (
  SELECT 1 FROM "SmsTemplateTranslation" tr
  WHERE tr."templateId" = t.id AND tr.locale = 'fa'
);