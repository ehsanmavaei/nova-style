import { CartStatus, ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { CouponError, couponLineContext, validateCartCoupon } from "@/server/checkout/coupon";
import type { ShopLocale } from "@/i18n/config";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { prisma } from "@/server/db/prisma";
import { groupProductTranslations, localizeProductText } from "@/server/content/product";
import { translationLocalesForQuery } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { resolveActiveCartId } from "./resolve-cart";

function emptyCartView() {
  return {
    items: [],
    subtotal: 0,
    couponCode: null as string | null,
    discountTotal: 0,
    couponError: null as string | null,
    totalAfterDiscount: 0,
  };
}

export async function getCartView(opts?: { customerId?: string; createIfMissing?: boolean }) {
  const locale = (await resolveLocale()) as ShopLocale;
  const contentPrimary = await getContentPrimaryLocale();
  const cartId = await resolveActiveCartId({ createIfMissing: opts?.createIfMissing });
  if (!cartId) {
    return emptyCartView();
  }
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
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
                  allowBackorder: true,
                  status: true,
                  deletedAt: true,
                  name: true,
                  shortDescription: true,
                  description: true,
                  seoTitle: true,
                  seoDescription: true,
                  normalizedName: true,
                  translations: { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!cart) {
    return { items: [], subtotal: 0, couponCode: null, discountTotal: 0, couponError: null };
  }
  const now = new Date();
  const items = cart.items
    .filter((row) => row.variant.deletedAt == null && row.variant.product.deletedAt == null && row.variant.product.status === ProductStatus.PUBLISHED)
    .map((row) => {
      const v = row.variant;
      const unitPrice = effectiveUnitPriceToman(v, now);
      const available = availableToSell(v.onHand, v.reserved);
      const grouped = groupProductTranslations(
        v.product.translations.map((t) => ({ ...t, productId: v.product.id })),
        locale,
        contentPrimary,
      );
      const localized = localizeProductText(
        v.product.slug,
        locale,
        grouped.get(v.product.id),
        v.product,
        contentPrimary,
      );
      return {
        id: row.id,
        variantId: v.id,
        productSlug: localized.storefrontSlug,
        productName: localized.name,
        sku: v.sku,
        quantity: row.quantity,
        unitPrice,
        lineTotal: unitPrice * row.quantity,
        available,
        allowBackorder: v.product.allowBackorder,
      };
    });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  let discountTotal = 0;
  let couponError: string | null = null;
  if (cart.couponCode && opts?.customerId && items.length > 0) {
    try {
      const ctx = await couponLineContext(items.map((i) => i.variantId));
      const c = await validateCartCoupon(
        cart.couponCode,
        opts.customerId,
        subtotal,
        ctx.productIds,
        ctx.categoryIds,
      );
      discountTotal = c.discountAmount;
    } catch (e) {
      if (e instanceof CouponError) {
        couponError = e.code;
      }
    }
  }
  return {
    items,
    subtotal,
    couponCode: cart.couponCode,
    discountTotal,
    couponError,
    totalAfterDiscount: subtotal - discountTotal,
  };
}

export async function addCartItem(variantId: string, quantity: number) {
  if (quantity <= 0) {
    throw new Error("invalid_quantity");
  }
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, deletedAt: null, isActive: true, product: { deletedAt: null, status: ProductStatus.PUBLISHED } },
    include: { product: true },
  });
  if (!variant) {
    throw new Error("variant_not_found");
  }
  const available = availableToSell(variant.onHand, variant.reserved);
  if (available <= 0 && !variant.product.allowBackorder) {
    throw new Error("out_of_stock");
  }
  const cartId = await resolveActiveCartId();
  if (!cartId) {
    throw new Error("cart_unavailable");
  }
  const existing = await prisma.cartItem.findFirst({
    where: { cartId, variantId, savedForLater: false },
  });
  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
    });
  } else {
    await prisma.cartItem.create({
      data: { cartId, variantId, quantity, savedForLater: false },
    });
  }
  await prisma.cart.update({ where: { id: cartId }, data: { status: CartStatus.ACTIVE } });
  return getCartView();
}

export async function updateCartItem(itemId: string, quantity: number) {
  const cartId = await resolveActiveCartId();
  if (!cartId) {
    throw new Error("item_not_found");
  }
  const row = await prisma.cartItem.findFirst({ where: { id: itemId, cartId, savedForLater: false } });
  if (!row) {
    throw new Error("item_not_found");
  }
  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  }
  return getCartView();
}

export async function removeCartItem(itemId: string) {
  const cartId = await resolveActiveCartId();
  if (!cartId) {
    throw new Error("item_not_found");
  }
  await prisma.cartItem.deleteMany({ where: { id: itemId, cartId } });
  return getCartView();
}
