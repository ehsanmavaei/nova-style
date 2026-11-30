import { CartStatus, OrderStatus, StockReservationStatus, type ShopLocale } from "@prisma/client";
import type { ShopLocale as ContentLocale } from "@/i18n/config";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { prisma } from "@/server/db/prisma";
import {
  localizedGeoName,
  localizedProductName,
  localizedShippingMethodName,
  localizedVariantLabel,
} from "@/server/content/checkout-snapshots";
import { storefrontErrorMessage } from "@/lib/i18n/storefront-error-codes";
import { buildCheckoutQuote, QuoteError } from "./build-quote";
import { scheduleReservationReleaseJob } from "@/jobs/schedule-reservation-release";
import { sendOrderSms } from "@/server/sms/order-sms";
import { resolveSmsLocaleForOwner } from "@/server/sms/resolve-locale";
import { buildOrderSmsVars, getStoreNameForLocale } from "@/server/sms/build-vars";
import { sendSmsTemplate } from "@/server/sms/send-template";
import { queueWebhookEvent } from "@/server/webhooks/queue-event";
import { notifyOwnerTelegram } from "@/server/telegram/notify-owner";

export class CheckoutError extends Error {
  constructor(
    readonly code: string,
    readonly status = 400,
  ) {
    super(code);
  }
}

function orderNumber(): string {
  return `${Date.now()}`.slice(-10);
}

type CheckoutInput = {
  addressId: string;
  shippingMethodId: string;
  customerNote?: string;
  expectedGrandTotal: number;
};

export async function createCheckoutOrder(
  customerId: string,
  input: CheckoutInput,
  idempotencyKey?: string,
  checkoutLocale?: ContentLocale,
) {
  const customerLocaleRow = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { preferredLocale: true },
  });
  const preferred =
    customerLocaleRow?.preferredLocale === "en" || customerLocaleRow?.preferredLocale === "fa"
      ? customerLocaleRow.preferredLocale
      : null;
  const requestLocale = (checkoutLocale ?? (await resolveLocale())) as ShopLocale;
  const locale = (preferred ?? requestLocale) as ShopLocale;
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      select: {
        id: true,
        number: true,
        grandTotal: true,
        paymentExpiresAt: true,
        customerId: true,
      },
    });
    if (existing) {
      if (existing.customerId !== customerId) {
        throw new CheckoutError("idempotency_conflict", 409);
      }
      return {
        orderId: existing.id,
        orderNumber: existing.number,
        grandTotal: existing.grandTotal,
        expiresAt: existing.paymentExpiresAt,
        reused: true,
      };
    }
  }

  let quote;
  try {
    quote = await buildCheckoutQuote(customerId, input.addressId, input.shippingMethodId, locale);
  } catch (e) {
    if (e instanceof QuoteError) {
      throw new CheckoutError(e.code, e.code === "out_of_stock" || e.code === "price_changed" ? 409 : 400);
    }
    throw e;
  }
  if (quote.grandTotal !== input.expectedGrandTotal) {
    throw new CheckoutError("price_changed", 409);
  }

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) {
    throw new CheckoutError("customer_not_found", 404);
  }
  const address = await prisma.address.findFirst({
    where: { id: input.addressId, customerId, deletedAt: null },
    include: { province: true, city: true },
  });
  if (!address) {
    throw new CheckoutError("address_not_found", 404);
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const reservationMinutes = settings?.reservationMinutes ?? 15;
  const expiresAt = new Date(Date.now() + reservationMinutes * 60 * 1000);

  const cart = await prisma.cart.findFirst({
    where: { customerId, status: CartStatus.ACTIVE },
    include: {
      items: {
        where: { savedForLater: false },
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  slug: true,
                  deletedAt: true,
                  status: true,
                  allowBackorder: true,
                  weightGrams: true,
                },
              },
              values: { include: { attributeValue: true } },
            },
          },
        },
      },
    },
  });
  if (!cart?.items.length) {
    throw new CheckoutError("cart_empty", 400);
  }

  const now = new Date();

  const [provinceName, cityName, shippingMethodName] = await Promise.all([
    localizedGeoName("province", address.provinceId, locale as ContentLocale),
    localizedGeoName("city", address.cityId, locale as ContentLocale),
    localizedShippingMethodName(input.shippingMethodId, locale as ContentLocale),
  ]);

  const preparedLines = await Promise.all(
    cart.items.map(async (item) => {
      const v = item.variant;
      const [productName, variantLabel] = await Promise.all([
        localizedProductName(v.productId, locale as ContentLocale),
        localizedVariantLabel(v.id, locale as ContentLocale),
      ]);
      return { item, v, productName, variantLabel };
    }),
  );

  try {
    const result = await prisma.$transaction(async (tx) => {
      for (const item of cart.items) {
        const v = item.variant;
        const unitPrice = effectiveUnitPriceToman(v, now);
        const quoted = quote.items.find((q) => q.variantId === v.id);
        if (!quoted || quoted.unitPrice !== unitPrice) {
          throw new CheckoutError("price_changed", 409);
        }
      }

      const lineSnapshots = [];
      for (const { item, v, productName, variantLabel } of preparedLines) {
        const rows = await tx.$queryRaw<
          { id: string; onHand: number; reserved: number; allowBackorder: boolean }[]
        >`
          SELECT v.id, v."onHand", v.reserved, p."allowBackorder" as "allowBackorder"
          FROM "ProductVariant" v
          JOIN "Product" p ON p.id = v."productId"
          WHERE v.id = ${v.id}::uuid
          FOR UPDATE OF v
        `;
        const row = rows[0];
        if (!row) throw new CheckoutError("variant_not_found", 404);
        const available = availableToSell(row.onHand, row.reserved);
        if (!row.allowBackorder && available < item.quantity) {
          throw new CheckoutError("out_of_stock", 409);
        }
        const newReserved = row.reserved + item.quantity;
        if (!row.allowBackorder && newReserved > row.onHand) {
          throw new CheckoutError("out_of_stock", 409);
        }
        await tx.productVariant.update({
          where: { id: row.id },
          data: { reserved: newReserved },
        });
        const unitPrice = effectiveUnitPriceToman(v, now);
        lineSnapshots.push({
          variantId: v.id,
          productId: v.productId,
          productName,
          variantLabel,
          sku: v.sku,
          quantity: item.quantity,
          unitPrice,
          backorderedQty: row.allowBackorder ? Math.max(0, item.quantity - available) : 0,
        });
      }

      const order = await tx.order.create({
        data: {
          number: orderNumber(),
          customerId,
          phone: customer.phone,
          locale,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: quote.subtotal,
          discountTotal: quote.discountTotal,
          shippingTotal: quote.shippingTotal,
          vatTotal: 0,
          grandTotal: quote.grandTotal,
          couponCode: quote.couponCode,
          idempotencyKey: idempotencyKey ?? null,
          shippingMethodName: shippingMethodName || quote.selectedMethodName,
          shippingSnapshot: quote.selectedSnapshot,
          addressSnapshot: {
            recipientName: address.recipientName,
            phone: address.phone,
            line: address.line,
            province: provinceName,
            city: cityName,
            postalCode: address.postalCode,
          },
          customerNote: input.customerNote?.trim() || null,
          paymentExpiresAt: expiresAt,
        },
      });

      if (quote.couponCode && quote.discountTotal > 0) {
        const discount = await tx.discount.findFirst({ where: { code: quote.couponCode } });
        if (discount) {
          await tx.discountRedemption.create({
            data: {
              discountId: discount.id,
              orderId: order.id,
              customerId,
              phone: customer.phone,
              amount: quote.discountTotal,
            },
          });
          await tx.discount.update({
            where: { id: discount.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }

      for (const line of lineSnapshots) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: line.productId,
            variantId: line.variantId,
            productName: line.productName,
            variantLabel: line.variantLabel,
            sku: line.sku,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
            backorderedQty: line.backorderedQty,
          },
        });
        await tx.stockReservation.create({
          data: {
            variantId: line.variantId,
            orderId: order.id,
            quantity: line.quantity,
            status: StockReservationStatus.ACTIVE,
            expiresAt,
          },
        });
      }

      await tx.cart.update({
        where: { id: cart.id },
        data: { status: CartStatus.CONVERTED, couponCode: null },
      });

      return {
        orderId: order.id,
        orderNumber: order.number,
        grandTotal: order.grandTotal,
        expiresAt,
        locale: order.locale as ContentLocale,
      };
    });

    await scheduleReservationReleaseJob(result.orderId, result.expiresAt);
    await sendOrderSms(customer.phone, "ORDER_PLACED", {
      id: result.orderId,
      number: result.orderNumber,
      grandTotal: result.grandTotal,
      locale: result.locale,
    });
    const ownerPhone = settings?.ownerPhone ?? settings?.supportPhone;
    if (ownerPhone) {
      const ownerLocale = await resolveSmsLocaleForOwner();
      const storeName = await getStoreNameForLocale(ownerLocale);
      const vars = buildOrderSmsVars({
        locale: ownerLocale,
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        grandTotal: result.grandTotal,
        storeName,
      });
      await sendSmsTemplate(ownerPhone, "OWNER_NEW_ORDER", vars, ownerLocale);
    }
    await queueWebhookEvent("order.created", {
      orderId: result.orderId,
      number: result.orderNumber,
      grandTotal: result.grandTotal,
    });
    try {
      await notifyOwnerTelegram(`سفارش جدید ${result.orderNumber} — ${result.grandTotal} تومان`);
    } catch {
      /* optional channel */
    }
    return { ...result, reused: false };
  } catch (e) {
    if (e instanceof CheckoutError) {
      throw e;
    }
    throw new CheckoutError("checkout_failed", 500);
  }
}

export function checkoutErrorMessage(code: string): string {
  return storefrontErrorMessage(code);
}
