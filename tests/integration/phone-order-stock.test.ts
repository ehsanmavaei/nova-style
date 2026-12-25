import {
  CartStatus,
  PaymentProvider,
  PaymentStatus,
  StockLogReason,
  StockReservationStatus,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { applyVerifiedPayment } from "@/server/payments/apply-verified-payment";
import { createManualPhoneOrder } from "@/server/orders/manual-phone-order";

async function createPublishedVariant(onHand: number, allowBackorder = false) {
  const category = await prisma.category.findFirstOrThrow();
  return prisma.product.create({
    data: {
      name: "سفارش تلفنی",
      slug: `phone-order-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      normalizedName: "سفارش تلفنی",
      primaryCategoryId: category.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      allowBackorder,
      variants: {
        create: {
          sku: `PHONE-${Date.now()}-${Math.random().toString(16).slice(2)}`,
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
  const phone = `0917${String(Date.now()).slice(-7)}${Math.floor(Math.random() * 10)}`.slice(0, 11);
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
      authority: `PHONE-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    },
  });
  return { order, payment };
}

async function placePhoneOrder(variantId: string, quantity: number) {
  const staff = await prisma.staffUser.findFirstOrThrow();
  const phone = `0916${String(Date.now()).slice(-7)}${Math.floor(Math.random() * 10)}`.slice(0, 11);
  return createManualPhoneOrder(staff.id, {
    phone,
    recipientName: "تلفنی",
    addressLine: "آدرس",
    provinceName: "تهران",
    cityName: "تهران",
    lines: [{ variantId, quantity }],
    shippingTotal: 0,
  });
}

describe("phone order stock", () => {
  it("sells free units and leaves another customer's hold in place", async () => {
    const product = await createPublishedVariant(2);
    const variantId = product.variants[0]!.id;
    const held = await checkoutQuantity(variantId, 1);

    const beforePhone = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(beforePhone.onHand).toBe(2);
    expect(beforePhone.reserved).toBe(1);

    const phoneOrder = await placePhoneOrder(variantId, 1);
    const afterPhone = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const hold = await prisma.stockReservation.findFirstOrThrow({
      where: { orderId: held.order.orderId, variantId },
    });
    const phoneLog = await prisma.stockLog.findFirstOrThrow({
      where: { orderId: phoneOrder.orderId, variantId, reason: StockLogReason.SALE },
    });

    expect(afterPhone.onHand).toBe(1);
    expect(afterPhone.reserved).toBe(1);
    expect(hold.status).toBe(StockReservationStatus.ACTIVE);
    expect(hold.quantity).toBe(1);
    expect(phoneLog.oldReserved).toBe(1);
    expect(phoneLog.newReserved).toBe(1);
    expect(phoneLog.oldOnHand).toBe(2);
    expect(phoneLog.newOnHand).toBe(1);

    const paid = await applyVerifiedPayment(held.payment.id);
    const afterPay = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const consumed = await prisma.stockReservation.findFirstOrThrow({
      where: { orderId: held.order.orderId, variantId },
    });

    expect(paid.needsManualAction).toBe(false);
    expect(afterPay.onHand).toBe(0);
    expect(afterPay.reserved).toBe(0);
    expect(consumed.status).toBe(StockReservationStatus.CONSUMED);
  });

  it("refuses a phone order when the remaining units are held", async () => {
    const product = await createPublishedVariant(1);
    const variantId = product.variants[0]!.id;
    await checkoutQuantity(variantId, 1);

    const held = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(held.onHand).toBe(1);
    expect(held.reserved).toBe(1);

    await expect(placePhoneOrder(variantId, 1)).rejects.toThrow("out_of_stock");

    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(after.onHand).toBe(1);
    expect(after.reserved).toBe(1);
  });

  it("ships a backorder phone order from on-hand stock and leaves reserved unchanged", async () => {
    const product = await createPublishedVariant(1, true);
    const variantId = product.variants[0]!.id;
    await checkoutQuantity(variantId, 1);

    const phoneOrder = await placePhoneOrder(variantId, 2);
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const phoneLog = await prisma.stockLog.findFirstOrThrow({
      where: { orderId: phoneOrder.orderId, variantId, reason: StockLogReason.SALE },
    });

    expect(after.onHand).toBe(0);
    expect(after.reserved).toBe(1);
    expect(phoneLog.oldReserved).toBe(1);
    expect(phoneLog.newReserved).toBe(1);
  });
});
