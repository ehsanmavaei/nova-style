import { CartStatus } from "@prisma/client";
import { CouponError, couponLineContext, validateCartCoupon } from "@/server/checkout/coupon";
import { quoteErrorMessage } from "@/server/checkout/build-quote";
import { prisma } from "@/server/db/prisma";
import { resolveActiveCartId } from "./resolve-cart";
import { getCartView } from "./cart-service";

export class CartCouponError extends Error {
  constructor(
    readonly code: string,
    readonly messageFa: string,
  ) {
    super(code);
  }
}

export async function applyCartCoupon(code: string, customerId?: string) {
  const cartId = await resolveActiveCartId();
  if (!cartId) {
    throw new CartCouponError("cart_empty", quoteErrorMessage("cart_empty"));
  }
  const normalized = code.trim().toUpperCase();
  if (normalized.length < 2) {
    throw new CartCouponError("invalid_code", quoteErrorMessage("invalid_code"));
  }
  const discount = await prisma.discount.findFirst({
    where: { code: normalized, isActive: true, isAutomatic: false },
  });
  if (!discount) {
    throw new CartCouponError("not_found", quoteErrorMessage("not_found"));
  }
  const now = new Date();
  if (now < discount.startsAt || now > discount.endsAt) {
    throw new CartCouponError("expired", quoteErrorMessage("expired"));
  }

  if (customerId) {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          where: { savedForLater: false },
          include: { variant: true },
        },
      },
    });
    if (!cart) {
      throw new CartCouponError("cart_empty", quoteErrorMessage("cart_empty"));
    }
    const variantIds = cart.items.map((i) => i.variantId);
    const ctx = await couponLineContext(variantIds);
    const subtotal = await getCartView().then((v) => v.subtotal);
    try {
      await validateCartCoupon(normalized, customerId, subtotal, ctx.productIds, ctx.categoryIds);
    } catch (e) {
      if (e instanceof CouponError) {
        throw new CartCouponError(e.code, quoteErrorMessage(e.code));
      }
      throw e;
    }
  }

  await prisma.cart.update({
    where: { id: cartId, status: CartStatus.ACTIVE },
    data: { couponCode: normalized },
  });
  return getCartView({ customerId });
}

export async function removeCartCoupon() {
  const cartId = await resolveActiveCartId();
  if (!cartId) {
    return getCartView({ createIfMissing: false });
  }
  await prisma.cart.update({
    where: { id: cartId, status: CartStatus.ACTIVE },
    data: { couponCode: null },
  });
  const customerId = (
    await prisma.cart.findUnique({ where: { id: cartId }, select: { customerId: true } })
  )?.customerId;
  return getCartView({ customerId: customerId ?? undefined });
}
