import {
  CartStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  StockLogReason,
} from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { releaseOrderReservations } from "@/server/inventory/release-reservations";
import { applyVerifiedPayment } from "@/server/payments/apply-verified-payment";
import { handleZarinpalCallback } from "@/server/payments/handle-zarinpal-callback";
import { resetZarinpalHttpFetch, setZarinpalHttpFetch } from "@/server/payments/zarinpal";
import { tomanToRial } from "@/server/payments/toman-rial";

function mockZarinpalSuccess(amountToman: number) {
  const authority = `A${Date.now()}`;
  setZarinpalHttpFetch(async (url, init) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as { amount: number };
    if (String(url).includes("request.json")) {
      expect(body.amount).toBe(tomanToRial(amountToman));
      return new Response(
        JSON.stringify({ data: { code: 100, message: "ok", authority } }),
        { status: 200 },
      );
    }
    if (String(url).includes("verify.json")) {
      return new Response(
        JSON.stringify({ data: { code: 100, message: "ok", ref_id: 12345 } }),
        { status: 200 },
      );
    }
    return new Response("{}", { status: 404 });
  });
  return authority;
}

describe("zarinpal payments", () => {
  afterEach(() => {
    resetZarinpalHttpFetch();
    vi.restoreAllMocks();
  });

  async function setupOrder(onHand = 5) {
    process.env.RESERVATION_RELEASE_DELAY_MS = "120000";
    const province = await prisma.province.findFirstOrThrow();
    const city = await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } });
    const category = await prisma.category.findFirstOrThrow();
    const product = await prisma.product.create({
      data: {
        name: "پرداخت تست",
        slug: `pay-${Date.now()}`,
        normalizedName: "پرداخت",
        primaryCategoryId: category.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        variants: { create: { sku: `PAY-${Date.now()}`, price: 100_000, onHand, reserved: 0 } },
        categories: { create: { categoryId: category.id } },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0]!.id;
    const phone = `0917${String(Date.now()).slice(-7)}`;
    const customer = await prisma.customer.create({ data: { phone } });
    const address = await prisma.address.create({
      data: {
        customerId: customer.id,
        title: "خانه",
        recipientName: "تست",
        phone,
        provinceId: province.id,
        cityId: city.id,
        line: "تست",
      },
    });
    const cart = await prisma.cart.create({ data: { customerId: customer.id, status: CartStatus.ACTIVE } });
    await prisma.cartItem.create({ data: { cartId: cart.id, variantId, quantity: 1, savedForLater: false } });
    const quote = await buildCheckoutQuote(customer.id, address.id);
    const order = await createCheckoutOrder(customer.id, {
      addressId: address.id,
      shippingMethodId: quote.selectedMethodId!,
      expectedGrandTotal: quote.grandTotal,
    });
    const authority = mockZarinpalSuccess(quote.grandTotal);
    const payment = await prisma.payment.create({
      data: {
        orderId: order.orderId,
        provider: PaymentProvider.ZARINPAL,
        status: PaymentStatus.PENDING,
        amount: quote.grandTotal,
        authority,
      },
    });
    const variantBefore = await prisma.productVariant.findUnique({ where: { id: variantId } });
    return { order, payment, variantId, variantBefore, quote, product, customer, address, cart };
  }

  it("duplicate callback does not double sale", async () => {
    const { payment, variantId, variantBefore } = await setupOrder();
    await applyVerifiedPayment(payment.id);
    const v1 = await prisma.productVariant.findUnique({ where: { id: variantId } });
    expect(v1!.onHand).toBe((variantBefore!.onHand ?? 0) - 1);
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    const v2 = await prisma.productVariant.findUnique({ where: { id: variantId } });
    expect(v2!.onHand).toBe(v1!.onHand);
    const logs = await prisma.stockLog.count({
      where: { orderId: payment.orderId, reason: StockLogReason.SALE },
    });
    expect(logs).toBe(1);
  });

  it("failed verify leaves on_hand unchanged", async () => {
    const { payment, variantId, variantBefore } = await setupOrder();
    setZarinpalHttpFetch(async () =>
      new Response(JSON.stringify({ data: { code: -22, message: "fail" } }), { status: 200 }),
    );
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
    expect(v!.onHand).toBe(variantBefore!.onHand);
  });

  it("late payment re-reserves when stock is available", async () => {
    const { payment, order, variantId } = await setupOrder(3);
    await releaseOrderReservations(order.orderId);
    const before = await prisma.productVariant.findUnique({ where: { id: variantId } });
    const result = await applyVerifiedPayment(payment.id);
    const after = await prisma.productVariant.findUnique({ where: { id: variantId } });
    expect(result.needsManualAction).toBe(false);
    expect(after!.onHand).toBe(before!.onHand - 1);
    const updated = await prisma.order.findUnique({ where: { id: order.orderId } });
    expect(updated?.status).toBe(OrderStatus.PAID);
  });
});
