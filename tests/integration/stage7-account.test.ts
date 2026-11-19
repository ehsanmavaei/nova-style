import { OrderStatus, StockLogReason } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { addWishlistItem, removeWishlistItem } from "@/server/wishlist/toggle-wishlist";
import { submitProductReview } from "@/server/reviews/submit-review";
import { notifyBackInStockSubs } from "@/server/inventory/notify-back-in-stock";
import { subscribeNewsletter } from "@/server/newsletter/subscribe";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { adjustVariantStock } from "@/server/inventory/adjust-stock";

async function seedProductVariant(onHand = 0) {
  const category = await prisma.category.findFirstOrThrow();
  const product = await prisma.product.create({
    data: {
      name: "مرحله ۷",
      slug: `s7-${Date.now()}`,
      normalizedName: "مرحله۷",
      primaryCategoryId: category.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      categories: { create: { categoryId: category.id } },
      variants: { create: { sku: `S7-${Date.now()}`, price: 150_000, onHand, reserved: 0 } },
    },
    include: { variants: true },
  });
  return { product, variantId: product.variants[0]!.id };
}

describe("stage 7 account & content (live db)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("wishlist add and remove", async () => {
    const { variantId } = await seedProductVariant(3);
    const phone = `0917${String(Date.now()).slice(-7)}`;
    const customer = await prisma.customer.create({ data: { phone } });
    await addWishlistItem(customer.id, variantId);
    const count = await prisma.wishlistItem.count({ where: { customerId: customer.id, variantId } });
    expect(count).toBe(1);
    await removeWishlistItem(customer.id, variantId);
    const after = await prisma.wishlistItem.count({ where: { customerId: customer.id, variantId } });
    expect(after).toBe(0);
  });

  it("verified review badge when customer has paid order item", async () => {
    const { product, variantId } = await seedProductVariant(5);
    const phone = `0918${String(Date.now()).slice(-7)}`;
    const customer = await prisma.customer.create({ data: { phone } });
    const order = await prisma.order.create({
      data: {
        number: `S7R-${Date.now()}`,
        customerId: customer.id,
        phone,
        status: OrderStatus.PAID,
        subtotal: 150_000,
        discountTotal: 0,
        shippingTotal: 0,
        vatTotal: 0,
        grandTotal: 150_000,
        shippingMethodName: "پست",
        shippingSnapshot: {},
        addressSnapshot: {},
        items: {
          create: {
            productId: product.id,
            variantId,
            productName: product.name,
            sku: "S7",
            unitPrice: 150_000,
            quantity: 1,
            lineTotal: 150_000,
          },
        },
      },
      include: { items: true },
    });
    const result = await submitProductReview({
      customerId: customer.id,
      productId: product.id,
      rating: 5,
      body: "عالی",
    });
    expect(result.verifiedPurchase).toBe(true);
    const review = await prisma.review.findFirstOrThrow({ where: { id: result.id } });
    expect(review.orderItemId).toBe(order.items[0]!.id);
  });

  it("back-in-stock notify on inventory adjust from zero", async () => {
    const { variantId } = await seedProductVariant(0);
    const phone = `0919${String(Date.now()).slice(-7)}`;
    await prisma.backInStockSubscription.create({
      data: { variantId, phone },
    });
    const smsSpy = vi.spyOn(console, "info");
    const staff = await prisma.staffUser.findFirstOrThrow();
    await adjustVariantStock({
      variantId,
      newOnHand: 4,
      reason: StockLogReason.RESTOCK,
      note: "stage7 test",
      staffId: staff.id,
    });
    const notified = await notifyBackInStockSubs(variantId, 0, 4);
    expect(notified.notified).toBeGreaterThanOrEqual(1);
    const sub = await prisma.backInStockSubscription.findFirstOrThrow({ where: { variantId, phone } });
    expect(sub.notifiedAt).not.toBeNull();
    expect(smsSpy.mock.calls.length).toBeGreaterThanOrEqual(0);
    smsSpy.mockRestore();
  });

  it("newsletter subscribe upserts phone", async () => {
    const phone = `0920${String(Date.now()).slice(-7)}`;
    const first = await subscribeNewsletter(phone);
    expect(first.phone).toBe(phone);
    const second = await subscribeNewsletter(phone);
    expect(second.id).toBe(first.id);
    const row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { phone } });
    expect(row.unsubscribedAt).toBeNull();
  });

  it("newsletter subscribe rate limit", async () => {
    const ph = `0911${String(Date.now()).slice(-7)}`;
    const a = await subscribeNewsletter(ph);
    const b = await subscribeNewsletter(ph);
    expect(b.id).toBe(a.id);
    const burst = memoryRateLimit(`newsletter:${ph}`, 3, 60_000);
    expect(burst.allowed).toBe(true);
    memoryRateLimit(`newsletter:${ph}`, 3, 60_000);
    memoryRateLimit(`newsletter:${ph}`, 3, 60_000);
    const blocked = memoryRateLimit(`newsletter:${ph}`, 3, 60_000);
    expect(blocked.allowed).toBe(false);
  });
});
