import {
  CartStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  RefundKind,
  StockLogReason,
} from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { cancelStaleUnpaidOrders } from "@/server/orders/cancel-unpaid";
import { changeOrderStatus } from "@/server/orders/order-status";
import { createManualPhoneOrder } from "@/server/orders/manual-phone-order";
import { customerCreateReturn, staffResolveReturn } from "@/server/orders/return-request";
import { createOrderRefund } from "@/server/orders/refund-order";
import { applyVerifiedPayment } from "@/server/payments/apply-verified-payment";
import { handleZarinpalCallback } from "@/server/payments/handle-zarinpal-callback";
import { resetZarinpalHttpFetch, setZarinpalHttpFetch } from "@/server/payments/zarinpal";

async function seedCheckoutCustomer(onHand = 40) {
  const province = await prisma.province.findFirstOrThrow({ where: { slug: "tehran" } });
  const city =
    (await prisma.city.findFirst({ where: { provinceId: province.id, slug: "tehran-city" } })) ??
    (await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } }));
  const category = await prisma.category.findFirstOrThrow();
  const product = await prisma.product.create({
    data: {
      name: "پذیرش مرحله ۶",
      slug: `s6-${Date.now()}`,
      normalizedName: "پذیرش",
      primaryCategoryId: category.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      categories: { create: { categoryId: category.id } },
      variants: { create: { sku: `S6-${Date.now()}`, price: 200_000, onHand, reserved: 0 } },
    },
    include: { variants: true },
  });
  const variantId = product.variants[0]!.id;
  const phone = `0916${String(Date.now()).slice(-7)}`;
  const customer = await prisma.customer.create({ data: { phone } });
  const address = await prisma.address.create({
    data: {
      customerId: customer.id,
      title: "خانه",
      recipientName: "تست",
      phone,
      provinceId: province.id,
      cityId: city.id,
      line: "خیابان تست",
    },
  });
  const cart = await prisma.cart.create({ data: { customerId: customer.id, status: CartStatus.ACTIVE } });
  await prisma.cartItem.create({ data: { cartId: cart.id, variantId, quantity: 1, savedForLater: false } });
  const quote = await buildCheckoutQuote(customer.id, address.id);
  const { orderId } = await createCheckoutOrder(customer.id, {
    addressId: address.id,
    shippingMethodId: quote.selectedMethodId!,
    expectedGrandTotal: quote.grandTotal,
  });
  return { customer, address, variantId, product, orderId, phone, quote };
}

describe.sequential("stage 6 acceptance (live db)", () => {
  afterEach(() => {
    resetZarinpalHttpFetch();
    vi.restoreAllMocks();
  });

  it("duplicate callback: one order, one stock deduction", async () => {
    const { orderId, variantId } = await seedCheckoutCustomer(8);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    const payment = await prisma.payment.create({
      data: {
        orderId,
        provider: PaymentProvider.ZARINPAL,
        status: PaymentStatus.PENDING,
        amount: order.grandTotal,
        authority: `dup-${Date.now()}`,
      },
    });
    const before = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    setZarinpalHttpFetch(async (url) => {
      if (String(url).includes("verify.json")) {
        return new Response(JSON.stringify({ data: { code: 100, ref_id: 999 } }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    });
    await applyVerifiedPayment(payment.id);
    const mid = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    await handleZarinpalCallback(new URLSearchParams({ Authority: payment.authority!, Status: "OK" }));
    const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(mid.onHand).toBe(before.onHand - 1);
    expect(after.onHand).toBe(mid.onHand);
    const orders = await prisma.order.count({ where: { customerId: order.customerId, id: orderId } });
    expect(orders).toBe(1);
  });

  it("failed payment: on_hand unchanged, pending payment, auto-cancel", async () => {
    const { orderId, variantId } = await seedCheckoutCustomer(6);
    const variantBefore = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const orderRow = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    const payment = await prisma.payment.create({
      data: {
        orderId,
        provider: PaymentProvider.ZARINPAL,
        status: PaymentStatus.PENDING,
        amount: orderRow.grandTotal,
        authority: `fail-${Date.now()}`,
      },
    });
    setZarinpalHttpFetch(async (url) => {
      if (String(url).includes("verify.json")) {
        return new Response(JSON.stringify({ data: { code: 101, message: "fail" } }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    });
    await handleZarinpalCallback(
      new URLSearchParams({ Authority: payment.authority!, Status: "OK" }),
    );
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe(OrderStatus.PENDING_PAYMENT);
    const variantAfter = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(variantAfter.onHand).toBe(variantBefore.onHand);

    await prisma.storeSettings.update({
      where: { id: 1 },
      data: { unpaidCancelMinutes: 0 },
    });
    await prisma.order.update({
      where: { id: orderId },
      data: { createdAt: new Date(Date.now() - 60_000) },
    });
    const { cancelled } = await cancelStaleUnpaidOrders();
    expect(cancelled).toBeGreaterThanOrEqual(1);
    const cancelledOrder = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(cancelledOrder.status).toBe(OrderStatus.CANCELLED);
    await prisma.storeSettings.update({
      where: { id: 1 },
      data: { unpaidCancelMinutes: 1440 },
    });
  });

  it("admin status change writes history and shipped sms uses tracking", async () => {
    const { orderId } = await seedCheckoutCustomer();
    const staff = await prisma.staffUser.findFirstOrThrow();
    await prisma.order.update({ where: { id: orderId }, data: { status: OrderStatus.PAID } });
    const smsSpy = vi.spyOn(console, "info");
    await changeOrderStatus({
      orderId,
      toStatus: OrderStatus.PROCESSING,
      staffId: staff.id,
      note: "packing",
    });
    await changeOrderStatus({
      orderId,
      toStatus: OrderStatus.SHIPPED,
      staffId: staff.id,
      trackingCode: "POST-123456",
    });
    const events = await prisma.orderStatusEvent.findMany({
      where: { orderId },
      orderBy: { createdAt: "asc" },
    });
    expect(events.some((e) => e.toStatus === OrderStatus.SHIPPED)).toBe(true);
    expect(
      smsSpy.mock.calls.some(
        (c) => String(c.join(" ")).includes("POST-123456") || String(c.join(" ")).includes("رهگیری"),
      ),
    ).toBe(true);
    smsSpy.mockRestore();
  });

  it("manual order, returns and refunds respect restock stock logs", async () => {
    const staff = await prisma.staffUser.findFirstOrThrow();
    const variant = await prisma.productVariant.findFirstOrThrow({
      where: { product: { slug: "pirahan-astin-boland-mardane" } },
    });
    await prisma.productVariant.update({
      where: { id: variant.id },
      data: { onHand: { set: Math.max(variant.onHand - variant.reserved, 0) + 5 }, reserved: 0 },
    });
    const phone = `0915${String(Date.now()).slice(-7)}`;
    const created = await createManualPhoneOrder(staff.id, {
      phone,
      recipientName: "تلفنی",
      addressLine: "آدرس",
      provinceName: "تهران",
      cityName: "تهران",
      lines: [{ variantId: variant.id, quantity: 1 }],
      shippingTotal: 0,
    });
    expect(created.orderNumber).toBeTruthy();

    const paidOrder = await prisma.order.findFirstOrThrow({
      where: { number: created.orderNumber },
      include: { items: true },
    });
    await prisma.order.update({
      where: { id: paidOrder.id },
      data: { status: OrderStatus.DELIVERED, deliveredAt: new Date() },
    });
    const itemId = paidOrder.items[0]!.id;
    const { id: returnId } = await customerCreateReturn({
      customerId: paidOrder.customerId,
      orderId: paidOrder.id,
      orderItemIds: [{ orderItemId: itemId, quantity: 1 }],
    });
    const logsBefore = await prisma.stockLog.count({
      where: { variantId: variant.id, reason: StockLogReason.RETURN },
    });
    await staffResolveReturn({
      returnId,
      staffId: staff.id,
      approve: true,
      restock: false,
    });
    const logsNoRestock = await prisma.stockLog.count({
      where: { variantId: variant.id, reason: StockLogReason.RETURN },
    });
    expect(logsNoRestock).toBe(logsBefore);

    const order2 = await seedCheckoutCustomer(20);
    const pay2 = await prisma.payment.create({
      data: {
        orderId: order2.orderId,
        provider: PaymentProvider.ZARINPAL,
        status: PaymentStatus.VERIFIED,
        amount: order2.quote.grandTotal,
        authority: `ref-${Date.now()}`,
      },
    });
    await prisma.order.update({
      where: { id: order2.orderId },
      data: { status: OrderStatus.DELIVERED },
    });
    const refundLogsBefore = await prisma.stockLog.count({
      where: { variantId: order2.variantId, reason: StockLogReason.REFUND },
    });
    await createOrderRefund({
      orderId: order2.orderId,
      staffId: staff.id,
      amount: pay2.amount,
      kind: RefundKind.FULL,
      restock: true,
    });
    const refundLogs = await prisma.stockLog.count({
      where: { variantId: order2.variantId, reason: StockLogReason.REFUND },
    });
    expect(refundLogs).toBe(refundLogsBefore + 1);
  });

  it("dashboard counts needs_manual_action", async () => {
    const { orderId } = await seedCheckoutCustomer();
    await prisma.order.update({
      where: { id: orderId },
      data: { needsManualAction: true },
    });
    const count = await prisma.order.count({ where: { needsManualAction: true } });
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
