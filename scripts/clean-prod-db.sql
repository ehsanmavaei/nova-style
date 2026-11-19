-- Manual production cleanup (run with psql after pg_dump backup).
-- Keeps: Permission, RolePermission, StoreSettings (id=1), SmsTemplate, Province, City,
--        HomepageSection, StaffUser with role OWNER.
-- Does NOT keep starter catalog — remove Nova/demo catalog and all transactional data.
-- Review scripts/clean-prod-db.md before running.

BEGIN;

-- Webhooks & logs
DELETE FROM "WebhookDelivery";
DELETE FROM "WebhookEndpoint";
DELETE FROM "ActivityLog";
DELETE FROM "SmsLog";

-- UGC & returns
DELETE FROM "ReviewImage";
DELETE FROM "Review";
DELETE FROM "Question";
DELETE FROM "ReturnItem";
DELETE FROM "ReturnRequest";

-- Orders & payments
DELETE FROM "DiscountRedemption";
DELETE FROM "Refund";
DELETE FROM "Payment";
DELETE FROM "OrderStatusEvent";
DELETE FROM "OrderNote";
DELETE FROM "StockReservation";
DELETE FROM "StockLog";
DELETE FROM "OrderItem";
DELETE FROM "Order";

-- Customers & carts
DELETE FROM "CartItem";
DELETE FROM "Cart";
DELETE FROM "WishlistItem";
DELETE FROM "RecentlyViewed";
DELETE FROM "BackInStockSubscription";
DELETE FROM "NewsletterSubscriber";
DELETE FROM "Session";
DELETE FROM "OtpChallenge";
DELETE FROM "Address";
DELETE FROM "Customer";

-- Staff (keep OWNER)
DELETE FROM "StaffUser" WHERE "role" <> 'OWNER';

-- Shipping & discounts
DELETE FROM "ShippingRate";
DELETE FROM "ShippingZoneLocation";
DELETE FROM "ShippingZone";
DELETE FROM "ShippingMethod";
DELETE FROM "DiscountTarget";
DELETE FROM "Discount";

DELETE FROM "SlugRedirect";

-- Catalog (full wipe — run db:seed:starter after on dev if needed)
DELETE FROM "ProductImage";
DELETE FROM "VariantValue";
DELETE FROM "ProductVariant";
DELETE FROM "ProductTag";
DELETE FROM "ProductSpec";
DELETE FROM "ProductCategory";
DELETE FROM "ProductOption";
DELETE FROM "Product";
DELETE FROM "Category";
DELETE FROM "Brand";
DELETE FROM "Tag";
DELETE FROM "AttributeValue";
DELETE FROM "Attribute";
DELETE FROM "MenuItem";
DELETE FROM "Menu";
DELETE FROM "Banner";
DELETE FROM "Faq";
DELETE FROM "Page";

COMMIT;