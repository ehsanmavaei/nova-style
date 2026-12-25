import {
  CartStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  StockLogReason,
  StockReservationStatus,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { releaseOrderReservations } from "@/server/inventory/release-reservations";
import { applyVerifiedPayment } from "@/server/payments/apply-verified-payment";
import { handleZarinpalCallback } from "@/server/payments/handle-zarinpal-callback";
import { resetZarinpalHttpFetch, setZarinpalHttpFetch } from "@/server/payments/zarinpal";

async function createPublishedVariant(onHand: number, allowBackorder = false) {
  const category = await prisma.category.findFirstOrThrow();
  return prisma.product.create({
    data: {
      name: "آخرین عدد",
      slug: `last-unit-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      normalizedName: "آخرین عدد",
      primaryCategoryId: category.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      allowBackorder,
      variants: {
        create: {
          sku: `LAST-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          price: 100_000,
          onHand,
          reserved: 0,
        },
      },
      categories: { create: { categoryId: category.id } },
    },
    include: { variants: true },
  });
}

async function checkoutQuantity(variantId: string, quantity: number) {
  const province = await prisma.province.findFirstOrThrow();
  const city = await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } });
  const phone = `0918${String(Date.now()).slice(-7)}${Math.floor(Math.random() * 10)}`.slice(0, 11);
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
  const cart = await prisma.cart.create({
    data: { customerId: customer.id, status: CartStatus.ACTIVE },
  });
  await prisma.cartItem.create({
    data: { cartId: cart.id, variantId, quantity, savedForLater: false },
  });
  const quote = await buildCheckoutQuote(customer.id, address.id);
  const order = await createCheckoutOrder(customer.id, {
    addressId: address.id,
    shippingMethodId: quote.selectedMethodId!,
    expectedGrandTotal: quote.grandTotal,
  });
  const payment = await prisma.payment.create({
    data: {
      orderId: order.orderId,
      provider: PaymentProvider.ZARINPAL,
      status: PaymentStatus.PENDING,
      amount: quote.grandTotal,
      authority: `LAST-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    },
  });
  return { customer, address, cart, order, payment };
}

describe("paying for reserved last units", () => {
  it("consumes stock when the paid order already holds the last unit", async () => {
    const product = await createPublishedVariant(1);
    const variantId = product.variants[0]!.id;
    const { order, payment } = await checkoutQuantity(variantId, 1);

    const reserved = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(reserved.onHand).toBe(1);
    expect(reserved.reserved).toBe(1);

    const result = await applyVerifiedPayment(payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: order.orderId } });
    const reservation = await prisma.stockReservation.findFirstOrThrow({
      where: { orderId: order.orderId, variantId },
    });
    const saleLogs = await prisma.stockLog.count({
      where: { orderId: order.orderId, reason: StockLogReason.SALE },
    });

    expect(result.needsManualAction).toBe(false);
    expect(paid.status).toBe(OrderStatus.PAID);
    expect(paid.needsManualAction).toBe(false);
    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(0);
    expect(reservation.status).toBe(StockReservationStatus.CONSUMED);
    expect(saleLogs).toBe(1);
  });

  it("does not consume units reserved by another order", async () => {
    const product = await createPublishedVariant(2);
    const variantId = product.variants[0]!.id;
    const first = await checkoutQuantity(variantId, 1);
    const second = await checkoutQuantity(variantId, 1);

    const held = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(held.onHand).toBe(2);
    expect(held.reserved).toBe(2);

    const result = await applyVerifiedPayment(first.payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const otherReservation = await prisma.stockReservation.findFirstOrThrow({
      where: { orderId: second.order.orderId, variantId },
    });

    expect(result.needsManualAction).toBe(false);
    expect(after.onHand).toBe(1);
    expect(after.reserved).toBe(1);
    expect(otherReservation.status).toBe(StockReservationStatus.ACTIVE);
  });

  it("re-reserves and consumes the last unit on a late payment", async () => {
    const product = await createPublishedVariant(1);
    const variantId = product.variants[0]!.id;
    const { order, payment } = await checkoutQuantity(variantId, 1);
    await releaseOrderReservations(order.orderId);

    const released = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(released.onHand).toBe(1);
    expect(released.reserved).toBe(0);

    const result = await applyVerifiedPayment(payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: order.orderId } });

    expect(result.needsManualAction).toBe(false);
    expect(paid.needsManualAction).toBe(false);
    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(0);
  });

  it("flags a late payment when another buyer holds the last unit", async () => {
    const product = await createPublishedVariant(1);
    const variantId = product.variants[0]!.id;
    const first = await checkoutQuantity(variantId, 1);
    await releaseOrderReservations(first.order.orderId);
    const second = await checkoutQuantity(variantId, 1);

    const result = await applyVerifiedPayment(first.payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: first.order.orderId } });
    const otherReservation = await prisma.stockReservation.findFirstOrThrow({
      where: { orderId: second.order.orderId, variantId },
    });

    expect(result.needsManualAction).toBe(true);
    expect(paid.status).toBe(OrderStatus.PAID);
    expect(paid.needsManualAction).toBe(true);
    expect(after.onHand).toBe(1);
    expect(after.reserved).toBe(1);
    expect(otherReservation.status).toBe(StockReservationStatus.ACTIVE);
  });

  it("does not sell the last unit twice on a repeated callback", async () => {
    const product = await createPublishedVariant(1);
    const variantId = product.variants[0]!.id;
    const { payment } = await checkoutQuantity(variantId, 1);

    await applyVerifiedPayment(payment.id);
    setZarinpalHttpFetch(async (url) => {
      if (String(url).includes("verify.json")) {
        return new Response(
          JSON.stringify({ data: { code: 100, message: "ok", ref_id: 12345 } }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    });
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    resetZarinpalHttpFetch();

    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const saleLogs = await prisma.stockLog.count({
      where: { orderId: payment.orderId, reason: StockLogReason.SALE },
    });
    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(0);
    expect(saleLogs).toBe(1);
  });

  it("consumes a backorder reservation when on-hand is already zero", async () => {
    const product = await createPublishedVariant(0, true);
    const variantId = product.variants[0]!.id;
    const { order, payment } = await checkoutQuantity(variantId, 1);

    const reserved = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(reserved.onHand).toBe(0);
    expect(reserved.reserved).toBe(1);

    const result = await applyVerifiedPayment(payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: order.orderId } });

    expect(result.needsManualAction).toBe(false);
    expect(paid.needsManualAction).toBe(false);
    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(0);
  });

  it("uses the reservation hold when item and reservation quantities differ", async () => {
    const product = await createPublishedVariant(2);
    const variantId = product.variants[0]!.id;
    const { order, payment } = await checkoutQuantity(variantId, 1);

    await prisma.orderItem.updateMany({
      where: { orderId: order.orderId, variantId },
      data: { quantity: 2 },
    });

    const result = await applyVerifiedPayment(payment.id);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });

    expect(result.needsManualAction).toBe(false);
    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(0);
  });
});
