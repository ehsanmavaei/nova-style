import { CartStatus, ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { t } from "@/lib/i18n";
import { prisma } from "@/server/db/prisma";
import { CouponError, couponLineContext, validateCartCoupon } from "./coupon";
import { cartTotalWeightGrams, quoteShippingForCart } from "@/server/shipping/quote-cart";

export class QuoteError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export type CheckoutQuote = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  couponCode: string | null;
  freeShipping: boolean;
  shippingOptions: Awaited<ReturnType<typeof quoteShippingForCart>>;
  items: {
    variantId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    available: number;
  }[];
};

export async function buildCheckoutQuote(customerId: string, addressId: string, shippingMethodId?: string) {
  const address = await prisma.address.findFirst({
    where: { id: addressId, customerId, deletedAt: null },
  });
  if (!address) {
    throw new QuoteError("address_not_found");
  }
  const cart = await prisma.cart.findFirst({
    where: { customerId, status: CartStatus.ACTIVE },
    include: {
      items: {
        where: { savedForLater: false },
        include: {
          variant: { include: { product: { include: { categories: true } } } },
        },
      },
    },
  });
  if (!cart?.items.length) {
    throw new QuoteError("cart_empty");
  }

  const now = new Date();
  const items = [];
  const weightLines = [];
  for (const row of cart.items) {
    const v = row.variant;
    if (v.deletedAt || v.product.deletedAt || v.product.status !== ProductStatus.PUBLISHED) {
      throw new QuoteError("product_unavailable");
    }
    const unitPrice = effectiveUnitPriceToman(v, now);
    const available = availableToSell(v.onHand, v.reserved);
    if (!v.product.allowBackorder && available < row.quantity) {
      throw new QuoteError("out_of_stock");
    }
    items.push({
      variantId: v.id,
      productName: v.product.name,
      sku: v.sku,
      quantity: row.quantity,
      unitPrice,
      lineTotal: unitPrice * row.quantity,
      available,
    });
    weightLines.push({
      quantity: row.quantity,
      weightGrams: v.weightGrams,
      productWeightGrams: v.product.weightGrams,
    });
  }
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);

  let discountTotal = 0;
  let freeShipping = false;
  let couponCode: string | null = null;
  if (cart.couponCode) {
    try {
      const ctx = await couponLineContext(items.map((i) => i.variantId));
      const c = await validateCartCoupon(
        cart.couponCode,
        customerId,
        subtotal,
        ctx.productIds,
        ctx.categoryIds,
      );
      couponCode = c.code;
      discountTotal = c.discountAmount;
      freeShipping = c.freeShipping;
    } catch (e) {
      if (e instanceof CouponError) {
        throw new QuoteError(e.code);
      }
      throw e;
    }
  }

  const subtotalAfterDiscount = subtotal - discountTotal;
  const shippingOptions = await quoteShippingForCart({
    provinceId: address.provinceId,
    cityId: address.cityId,
    subtotalAfterDiscount,
    totalWeightGrams: cartTotalWeightGrams(weightLines),
    freeShippingForced: freeShipping,
  });
  if (!shippingOptions.length) {
    throw new QuoteError("shipping_unavailable");
  }
  const selected =
    (shippingMethodId
      ? shippingOptions.find((o) => o.methodId === shippingMethodId)
      : undefined) ?? shippingOptions[0];
  if (!selected) {
    throw new QuoteError("shipping_unavailable");
  }
  const shippingTotal = selected.cost;
  const grandTotal = subtotalAfterDiscount + shippingTotal;

  return {
    subtotal,
    discountTotal,
    shippingTotal,
    grandTotal,
    couponCode,
    freeShipping,
    shippingOptions,
    items,
    selectedMethodId: selected.methodId,
    selectedSnapshot: selected.snapshot,
    selectedMethodName: selected.methodName,
  };
}

export function quoteErrorMessage(code: string): string {
  const map: Record<string, string> = {
    out_of_stock: t("checkout.errors.outOfStock"),
    price_changed: t("checkout.errors.priceChanged"),
    cart_empty: t("checkout.errors.cartEmpty"),
    address_not_found: t("checkout.errors.addressNotFound"),
    shipping_unavailable: t("checkout.errors.shippingUnavailable"),
    not_found: t("coupon.errors.notFound"),
    expired: t("coupon.errors.expired"),
    min_order: t("coupon.errors.minOrder"),
    limit_total: t("coupon.errors.limitTotal"),
    limit_customer: t("coupon.errors.limitCustomer"),
    not_applicable: t("coupon.errors.notApplicable"),
    invalid_code: t("coupon.errors.invalid"),
  };
  return map[code] ?? t("errors.generic");
}
