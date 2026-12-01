-- Insert missing SmsTemplate event rows only (preserves customized legacy bodies).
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