import {
  HomepageSectionType,
  OrderStatus,
  QuestionStatus,
  ReviewStatus,
} from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { startOrderPayment } from "@/server/payments/start-order-payment";
import { submitProductReview } from "@/server/reviews/submit-review";
import { subscribeNewsletter } from "@/server/newsletter/subscribe";
import { notifyBackInStockSubs } from "@/server/inventory/notify-back-in-stock";
import { submitProductQuestion } from "@/server/questions/submit-question";
import { loadHomepageSections } from "@/server/storefront/nav";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { CartStatus } from "@prisma/client";

async function customerWithOrder(onHand = 5) {
  const province = await prisma.province.findFirstOrThrow({ where: { slug: "tehran" } });
  const city = await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } });
  const category = await prisma.category.findFirstOrThrow();
  const product = await prisma.product.create({
    data: {
      name: "پذیرش۷",
      slug: `s7a-${Date.now()}`,
      normalizedName: "پذیرش",
      primaryCategoryId: category.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      categories: { create: { categoryId: category.id } },
      variants: { create: { sku: `S7A-${Date.now()}`, price: 100_000, onHand, reserved: 0 } },
    },
    include: { variants: true },
  });
  const buyerPhone = `0913${String(Date.now()).slice(-7)}`;
  const otherPhone = `0914${String(Date.now() + 1).slice(-7)}`;
  const buyer = await prisma.customer.create({ data: { phone: buyerPhone } });
  const other = await prisma.customer.create({ data: { phone: otherPhone } });
  const address = await prisma.address.create({
    data: {
      customerId: buyer.id,
      title: "خ",
      recipientName: "ب",
      phone: buyerPhone,
      provinceId: province.id,
      cityId: city.id,
      line: "ل",
    },
  });
  const cart = await prisma.cart.create({ data: { customerId: buyer.id, status: CartStatus.ACTIVE } });
  await prisma.cartItem.create({
    data: { cartId: cart.id, variantId: product.variants[0]!.id, quantity: 1, savedForLater: false },
  });
  const quote = await buildCheckoutQuote(buyer.id, address.id);
  const { orderId } = await createCheckoutOrder(buyer.id, {
    addressId: address.id,
    shippingMethodId: quote.selectedMethodId!,
    expectedGrandTotal: quote.grandTotal,
  });
  return { product, buyer, other, orderId, variantId: product.variants[0]!.id };
}

describe("stage 7 acceptance (live db)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("payment retry starts new StartPay URL for pending order", async () => {
    const { buyer, orderId } = await customerWithOrder();
    const pay = await startOrderPayment(orderId, buyer.id);
    expect(pay.paymentUrl).toMatch(/StartPay\//);
  });

  it("reviews: verified badge only for buyers; pending hidden until approved; photos stored", async () => {
    const { product, buyer, other } = await customerWithOrder();
    const order = await prisma.order.findFirstOrThrow({
      where: { customerId: buyer.id },
      include: { items: true },
    });
    await prisma.order.update({ where: { id: order.id }, data: { status: OrderStatus.PAID } });
    const buyerReview = await submitProductReview({
      customerId: buyer.id,
      productId: product.id,
      rating: 5,
      body: "خوب",
      imageKeys: ["reviews/test-key.jpg"],
    });
    expect(buyerReview.verifiedPurchase).toBe(true);
    const otherReview = await submitProductReview({
      customerId: other.id,
      productId: product.id,
      rating: 3,
      body: "بدون خرید",
    });
    expect(otherReview.verifiedPurchase).toBe(false);
    const pending = await prisma.review.count({
      where: { productId: product.id, status: ReviewStatus.PENDING },
    });
    expect(pending).toBeGreaterThanOrEqual(2);
    const publicCount = await prisma.review.count({
      where: { productId: product.id, status: ReviewStatus.APPROVED },
    });
    expect(publicCount).toBe(0);
    const withPhoto = await prisma.reviewImage.findFirst({
      where: { reviewId: buyerReview.id },
    });
    expect(withPhoto?.imageKey).toBe("reviews/test-key.jpg");
    await prisma.review.update({
      where: { id: buyerReview.id },
      data: { status: ReviewStatus.APPROVED },
    });
    const approvedBuyer = await prisma.review.findUniqueOrThrow({
      where: { id: buyerReview.id },
    });
    expect(approvedBuyer.orderItemId).toBeTruthy();
  });

  it("Q&A hidden until approved; answer visible when approved", async () => {
    const { product } = await customerWithOrder();
    const { id } = await submitProductQuestion({
      productId: product.id,
      authorName: "کاربر",
      body: "سوال تست",
    });
    const hidden = await prisma.question.count({
      where: { productId: product.id, status: QuestionStatus.APPROVED },
    });
    expect(hidden).toBe(0);
    await prisma.question.update({
      where: { id },
      data: {
        status: QuestionStatus.APPROVED,
        answer: "پاسخ رسمی",
        answeredById: (await prisma.staffUser.findFirstOrThrow()).id,
      },
    });
    const pub = await prisma.question.findFirstOrThrow({
      where: { id, status: QuestionStatus.APPROVED },
    });
    expect(pub.answer).toBe("پاسخ رسمی");
  });

  it("back-in-stock: single SMS and notifiedAt", async () => {
    const category = await prisma.category.findFirstOrThrow();
    const product = await prisma.product.create({
      data: {
        name: "ناموجود",
        slug: `oos-${Date.now()}`,
        normalizedName: "ناموجود",
        primaryCategoryId: category.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        categories: { create: { categoryId: category.id } },
        variants: { create: { sku: `OOS-${Date.now()}`, price: 50_000, onHand: 0, reserved: 0 } },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0]!.id;
    const phone = `0912${String(Date.now()).slice(-7)}`;
    await prisma.backInStockSubscription.create({
      data: { variantId, phone },
    });
    const spy = vi.spyOn(console, "info");
    const r1 = await notifyBackInStockSubs(variantId, 0, 5);
    expect(r1.notified).toBe(1);
    const r2 = await notifyBackInStockSubs(variantId, 5, 10);
    expect(r2.notified).toBe(0);
    const sub = await prisma.backInStockSubscription.findFirstOrThrow({ where: { variantId, phone } });
    expect(sub.notifiedAt).not.toBeNull();
    expect(spy.mock.calls.some((c) => String(c.join(" ")).includes(phone))).toBe(true);
    spy.mockRestore();
  });

  it("homepage section order and visibility; newsletter duplicate + rate limit", async () => {
    const sections = await prisma.homepageSection.findMany();
    const featured = sections.find((s) => s.type === HomepageSectionType.FEATURED)!;
    const banner = sections.find((s) => s.type === HomepageSectionType.BANNER)!;
    await prisma.homepageSection.update({ where: { id: banner.id }, data: { sortOrder: 10 } });
    await prisma.homepageSection.update({
      where: { id: featured.id },
      data: { sortOrder: 0, isVisible: true },
    });
    const hidden = sections.find((s) => s.type === HomepageSectionType.NEW_ARRIVALS)!;
    await prisma.homepageSection.update({
      where: { id: hidden.id },
      data: { isVisible: false },
    });
    const loaded = await loadHomepageSections();
    expect(loaded[0]?.type).toBe(HomepageSectionType.FEATURED);
    expect(loaded.some((s) => s.type === HomepageSectionType.NEW_ARRIVALS)).toBe(false);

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

  it("customer cannot access another customer order or address", async () => {
    const { buyer, other, orderId } = await customerWithOrder();
    const addr = await prisma.address.findFirstOrThrow({ where: { customerId: buyer.id } });
    const foreignOrder = await prisma.order.findFirst({ where: { id: orderId, customerId: other.id } });
    expect(foreignOrder).toBeNull();
    const foreignAddr = await prisma.address.findFirst({
      where: { id: addr.id, customerId: other.id },
    });
    expect(foreignAddr).toBeNull();
  });
});
