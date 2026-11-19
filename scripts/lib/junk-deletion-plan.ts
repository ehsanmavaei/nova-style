import type { PrismaClient } from "@prisma/client";
import {
  STARTER_CATEGORY_SLUGS,
  STARTER_DISCOUNT_CODE,
  STARTER_FAQ_QUESTIONS,
  STARTER_FOOTER_MENU_NAME,
  STARTER_HEADER_MENU_NAME,
  STARTER_PAGE_SLUGS,
  STARTER_PRODUCT_SLUGS,
} from "../../prisma/starter-catalog-slugs";

export type JunkDeleteStep = {
  label: string;
  run: (prisma: PrismaClient) => Promise<{ count: number }>;
};

/** Operational / transactional tables always cleared by reset-dev-db. */
export function junkDeleteSteps(): JunkDeleteStep[] {
  return [
    { label: "WebhookDelivery", run: (p) => p.webhookDelivery.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ActivityLog", run: (p) => p.activityLog.deleteMany().then((r) => ({ count: r.count })) },
    { label: "SmsLog", run: (p) => p.smsLog.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ReviewImage", run: (p) => p.reviewImage.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Review", run: (p) => p.review.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Question", run: (p) => p.question.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ReturnItem", run: (p) => p.returnItem.deleteMany().then((r) => ({ count: r.count })) },
    { label: "DiscountRedemption", run: (p) => p.discountRedemption.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Refund", run: (p) => p.refund.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Payment", run: (p) => p.payment.deleteMany().then((r) => ({ count: r.count })) },
    { label: "OrderStatusEvent", run: (p) => p.orderStatusEvent.deleteMany().then((r) => ({ count: r.count })) },
    { label: "OrderNote", run: (p) => p.orderNote.deleteMany().then((r) => ({ count: r.count })) },
    { label: "StockReservation", run: (p) => p.stockReservation.deleteMany().then((r) => ({ count: r.count })) },
    { label: "StockLog", run: (p) => p.stockLog.deleteMany().then((r) => ({ count: r.count })) },
    { label: "OrderItem", run: (p) => p.orderItem.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ReturnRequest", run: (p) => p.returnRequest.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Order", run: (p) => p.order.deleteMany().then((r) => ({ count: r.count })) },
    { label: "CartItem", run: (p) => p.cartItem.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Cart", run: (p) => p.cart.deleteMany().then((r) => ({ count: r.count })) },
    { label: "WishlistItem", run: (p) => p.wishlistItem.deleteMany().then((r) => ({ count: r.count })) },
    { label: "RecentlyViewed", run: (p) => p.recentlyViewed.deleteMany().then((r) => ({ count: r.count })) },
    { label: "BackInStockSubscription", run: (p) => p.backInStockSubscription.deleteMany().then((r) => ({ count: r.count })) },
    { label: "NewsletterSubscriber", run: (p) => p.newsletterSubscriber.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Session", run: (p) => p.session.deleteMany().then((r) => ({ count: r.count })) },
    { label: "OtpChallenge", run: (p) => p.otpChallenge.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Address", run: (p) => p.address.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Customer", run: (p) => p.customer.deleteMany().then((r) => ({ count: r.count })) },
    { label: "WebhookEndpoint", run: (p) => p.webhookEndpoint.deleteMany().then((r) => ({ count: r.count })) },
    { label: "SlugRedirect", run: (p) => p.slugRedirect.deleteMany().then((r) => ({ count: r.count })) },
    {
      label: "StaffUser (non-OWNER)",
      run: (p) =>
        p.staffUser.deleteMany({ where: { NOT: { role: "OWNER" } } }).then((r) => ({ count: r.count })),
    },
    {
      label: "Discount (non-starter)",
      run: (p) =>
        p.discount.deleteMany({ where: { code: { not: STARTER_DISCOUNT_CODE } } }).then((r) => ({ count: r.count })),
    },
    {
      label: "ShippingRate (non-starter zone)",
      run: async (p) => {
        const zones = await p.shippingZone.findMany({
          where: { name: { not: "ارسال سراسری" } },
          select: { id: true },
        });
        if (!zones.length) return { count: 0 };
        const r = await p.shippingRate.deleteMany({ where: { zoneId: { in: zones.map((z) => z.id) } } });
        return { count: r.count };
      },
    },
    {
      label: "ShippingZone (non-starter)",
      run: (p) =>
        p.shippingZone.deleteMany({ where: { name: { not: "ارسال سراسری" } } }).then((r) => ({ count: r.count })),
    },
    {
      label: "ShippingMethod (non-starter)",
      run: (p) =>
        p.shippingMethod
          .deleteMany({ where: { name: { not: "پست پیشتاز" } } })
          .then((r) => ({ count: r.count })),
    },
  ];
}

const starterCategoryList = [...STARTER_CATEGORY_SLUGS];
const starterProductList = [...STARTER_PRODUCT_SLUGS];
const starterPageList = [...STARTER_PAGE_SLUGS];

/** Remove catalog/content not part of the starter seed. */
export function starterCatalogWipeSteps(): JunkDeleteStep[] {
  return [
    {
      label: "Product (non-starter)",
      run: (p) =>
        p.product
          .deleteMany({ where: { slug: { notIn: starterProductList } } })
          .then((r) => ({ count: r.count })),
    },
    {
      label: "Category (non-starter)",
      run: (p) =>
        p.category
          .deleteMany({ where: { slug: { notIn: starterCategoryList } } })
          .then((r) => ({ count: r.count })),
    },
    {
      label: "Brand (non-starter)",
      run: async (p) => {
        const r = await p.brand.deleteMany({
          where: { slug: { notIn: ["banu-garment", "radin-wear", "arya-textile", "yekta-kids"] } },
        });
        return { count: r.count };
      },
    },
    {
      label: "Tag (non-starter)",
      run: async (p) => {
        const products = await p.product.findMany({
          where: { slug: { in: starterProductList } },
          select: { id: true },
        });
        const links = await p.productTag.findMany({
          where: { productId: { in: products.map((row) => row.id) } },
          select: { tagId: true },
        });
        const keep = [...new Set(links.map((l) => l.tagId))];
        const r = await p.tag.deleteMany({ where: { id: { notIn: keep } } });
        return { count: r.count };
      },
    },
    {
      label: "MenuItem (non-starter menus)",
      run: async (p) => {
        const keepMenus = await p.menu.findMany({
          where: { name: { in: [STARTER_HEADER_MENU_NAME, STARTER_FOOTER_MENU_NAME] } },
          select: { id: true },
        });
        const keepIds = keepMenus.map((m) => m.id);
        const r = await p.menuItem.deleteMany({ where: { menuId: { notIn: keepIds } } });
        return { count: r.count };
      },
    },
    {
      label: "Menu (non-starter)",
      run: (p) =>
        p.menu
          .deleteMany({
            where: { NOT: { name: { in: [STARTER_HEADER_MENU_NAME, STARTER_FOOTER_MENU_NAME] } } },
          })
          .then((r) => ({ count: r.count })),
    },
    {
      label: "Banner (non-starter)",
      run: async (p) => {
        const titles = ["کالکشن تابستانه زنانه", "پوشاک مردانه"];
        const r = await p.banner.deleteMany({ where: { NOT: { title: { in: titles } } } });
        return { count: r.count };
      },
    },
    {
      label: "Faq (non-starter)",
      run: (p) =>
        p.faq
          .deleteMany({ where: { NOT: { question: { in: [...STARTER_FAQ_QUESTIONS] } } } })
          .then((r) => ({ count: r.count })),
    },
    {
      label: "Page (non-starter)",
      run: (p) =>
        p.page.deleteMany({ where: { slug: { notIn: starterPageList } } }).then((r) => ({ count: r.count })),
    },
  ];
}

/** Full catalog wipe when --keep-starter is not set. */
export function fullCatalogWipeSteps(): JunkDeleteStep[] {
  return [
    { label: "ProductImage", run: (p) => p.productImage.deleteMany().then((r) => ({ count: r.count })) },
    { label: "VariantValue", run: (p) => p.variantValue.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ProductVariant", run: (p) => p.productVariant.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ProductTag", run: (p) => p.productTag.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ProductSpec", run: (p) => p.productSpec.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ProductCategory", run: (p) => p.productCategory.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ProductOption", run: (p) => p.productOption.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Product", run: (p) => p.product.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Category", run: (p) => p.category.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Brand", run: (p) => p.brand.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Tag", run: (p) => p.tag.deleteMany().then((r) => ({ count: r.count })) },
    { label: "AttributeValue", run: (p) => p.attributeValue.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Attribute", run: (p) => p.attribute.deleteMany().then((r) => ({ count: r.count })) },
    { label: "MenuItem", run: (p) => p.menuItem.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Menu", run: (p) => p.menu.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Banner", run: (p) => p.banner.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Faq", run: (p) => p.faq.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Page", run: (p) => p.page.deleteMany().then((r) => ({ count: r.count })) },
    { label: "Discount", run: (p) => p.discount.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ShippingRate", run: (p) => p.shippingRate.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ShippingZoneLocation", run: (p) => p.shippingZoneLocation.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ShippingZone", run: (p) => p.shippingZone.deleteMany().then((r) => ({ count: r.count })) },
    { label: "ShippingMethod", run: (p) => p.shippingMethod.deleteMany().then((r) => ({ count: r.count })) },
  ];
}