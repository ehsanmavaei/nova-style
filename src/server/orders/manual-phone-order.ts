import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ProductStatus,
  StockLogReason,
  StockReservationStatus,
} from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { prisma } from "@/server/db/prisma";
import { changeOrderStatus } from "./order-status";
import { sendOrderSms } from "@/server/sms/order-sms";

type LineInput = { variantId: string; quantity: number };

export async function createManualPhoneOrder(
  staffId: string,
  input: {
    phone: string;
    recipientName: string;
    addressLine: string;
    provinceName: string;
    cityName: string;
    lines: LineInput[];
    shippingTotal: number;
    customerNote?: string;
  },
) {
  const customer = await prisma.customer.upsert({
    where: { phone: input.phone },
    create: { phone: input.phone },
    update: {},
  });
  const now = new Date();
  let subtotal = 0;
  type VariantRow = NonNullable<Awaited<ReturnType<typeof prisma.productVariant.findFirst>>>;
  const lineSnapshots: {
    variant: VariantRow;
    productName: string;
    allowBackorder: boolean;
    quantity: number;
    unitPrice: number;
    label: string;
  }[] = [];
  for (const line of input.lines) {
    const variant = await prisma.productVariant.findFirst({
      where: {
        id: line.variantId,
        deletedAt: null,
        isActive: true,
        product: { deletedAt: null, status: ProductStatus.PUBLISHED },
      },
      include: { product: true, values: { include: { attributeValue: true } } },
    });
    if (!variant) throw new Error("variant_not_found");
    const v = variant;
    const unitPrice = effectiveUnitPriceToman(v, now);
    subtotal += unitPrice * line.quantity;
    const label = variant.values.map((v) => v.attributeValue.value).join(" / ") || variant.sku;
    lineSnapshots.push({
      variant: v,
      productName: v.product.name,
      allowBackorder: v.product.allowBackorder,
      quantity: line.quantity,
      unitPrice,
      label,
    });
  }
  const grandTotal = subtotal + input.shippingTotal;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        number: `${Date.now()}`.slice(-10),
        customerId: customer.id,
        phone: input.phone,
        status: OrderStatus.PAID,
        subtotal,
        discountTotal: 0,
        shippingTotal: input.shippingTotal,
        vatTotal: 0,
        grandTotal,
        shippingMethodName: "دستی",
        shippingSnapshot: { manual: true },
        addressSnapshot: {
          recipientName: input.recipientName,
          phone: input.phone,
          line: input.addressLine,
          province: input.provinceName,
          city: input.cityName,
        },
        customerNote: input.customerNote?.trim() || null,
        paidAt: now,
      },
    });

    await tx.payment.create({
      data: {
        orderId: created.id,
        provider: PaymentProvider.MANUAL,
        status: PaymentStatus.VERIFIED,
        amount: grandTotal,
        verifiedAt: now,
      },
    });

    for (const line of lineSnapshots) {
      const rows = await tx.$queryRaw<{ id: string; onHand: number; reserved: number }[]>`
        SELECT id, "onHand", reserved FROM "ProductVariant"
        WHERE id = ${line.variant.id}::uuid FOR UPDATE
      `;
      const row = rows[0];
      if (!row) throw new Error("variant_missing");
      const available = availableToSell(row.onHand, row.reserved);
      if (!line.allowBackorder && available < line.quantity) {
        throw new Error("out_of_stock");
      }
      const shipQty = Math.min(row.onHand, line.quantity);
      const newOnHand = row.onHand - shipQty;
      const newReserved = Math.max(0, row.reserved - line.quantity);
      await tx.productVariant.update({
        where: { id: row.id },
        data: { onHand: newOnHand, reserved: newReserved },
      });
      await tx.stockLog.create({
        data: {
          variantId: row.id,
          oldOnHand: row.onHand,
          newOnHand,
          oldReserved: row.reserved,
          newReserved,
          reason: StockLogReason.SALE,
          note: `سفارش تلفنی ${created.number}`,
          orderId: created.id,
        },
      });
      await tx.orderItem.create({
        data: {
          orderId: created.id,
          productId: line.variant.productId,
          variantId: line.variant.id,
          productName: line.productName,
          variantLabel: line.label,
          sku: line.variant.sku,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.unitPrice * line.quantity,
        },
      });
      await tx.stockReservation.create({
        data: {
          variantId: line.variant.id,
          orderId: created.id,
          quantity: line.quantity,
          status: StockReservationStatus.CONSUMED,
          expiresAt: now,
          closedAt: now,
        },
      });
    }

    await tx.orderStatusEvent.create({
      data: {
        orderId: created.id,
        toStatus: OrderStatus.PAID,
        staffId,
        note: "manual_phone_order",
      },
    });
    return created;
  });

  await changeOrderStatus({ orderId: order.id, toStatus: OrderStatus.PROCESSING, staffId });
  await sendOrderSms(customer.phone, "ORDER_PLACED", {
    id: order.id,
    number: order.number,
    grandTotal: order.grandTotal,
    locale: order.locale === "en" ? "en" : "fa",
  });
  return { orderId: order.id, orderNumber: order.number };
}
