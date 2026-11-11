import {
  CartStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  StockReservationStatus,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { releaseOrderReservations } from "@/server/inventory/release-reservations";
import { applyVerifiedPayment } from "@/server/payments/apply-verified-payment";

describe("late payment after reservation release", () => {
  it("marks needs_manual_action when stock is gone after release", async () => {
    const province = await prisma.province.findFirst();
    const city = province
      ? await prisma.city.findFirst({ where: { provinceId: province.id } })
      : null;
    if (!province || !city) throw new Error("geo_missing");

    const category = await prisma.category.findFirstOrThrow();
    const product = await prisma.product.create({
      data: {
        name: "تست پرداخت دیر",
        slug: `late-pay-${Date.now()}`,
        normalizedName: "تست",
        primaryCategoryId: category.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        variants: { create: { sku: `LATE-${Date.now()}`, price: 200_000, onHand: 1, reserved: 0 } },
        categories: { create: { categoryId: category.id } },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0]!.id;
    const phone = `0914${String(Date.now()).slice(-7)}`;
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
      data: { cartId: cart.id, variantId, quantity: 1, savedForLater: false },
    });

    const quote = await buildCheckoutQuote(customer.id, address.id);
    const order = await createCheckoutOrder(customer.id, {
      addressId: address.id,
      shippingMethodId: quote.selectedMethodId!,
      expectedGrandTotal: quote.grandTotal,
    });

    await releaseOrderReservations(order.orderId);
    await prisma.productVariant.update({
      where: { id: variantId },
      data: { onHand: 0, reserved: 0 },
    });

    const payment = await prisma.payment.create({
      data: {
        orderId: order.orderId,
        provider: PaymentProvider.ZARINPAL,
        status: PaymentStatus.PENDING,
        amount: quote.grandTotal,
        authority: `A${Date.now()}`,
      },
    });

    const result = await applyVerifiedPayment(payment.id);
    expect(result.needsManualAction).toBe(true);

    const updated = await prisma.order.findUnique({ where: { id: order.orderId } });
    expect(updated?.status).toBe(OrderStatus.PAID);
    expect(updated?.needsManualAction).toBe(true);

    const resv = await prisma.stockReservation.findMany({ where: { orderId: order.orderId } });
    expect(resv.some((r) => r.status === StockReservationStatus.CONSUMED)).toBe(false);

    await prisma.payment.delete({ where: { id: payment.id } });
    await prisma.order.delete({ where: { id: order.orderId } });
    await prisma.cart.delete({ where: { id: cart.id } });
    await prisma.address.delete({ where: { id: address.id } });
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.productCategory.deleteMany({ where: { productId: product.id } });
    await prisma.product.delete({ where: { id: product.id } });
    await prisma.customer.delete({ where: { id: customer.id } });
  });
});
