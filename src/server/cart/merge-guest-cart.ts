import { CartStatus, ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { prisma } from "@/server/db/prisma";
import { hashGuestToken } from "./guest-token";

export async function mergeGuestCartIntoCustomer(customerId: string, guestRawToken: string | null) {
  if (!guestRawToken) {
    return { merged: false, removed: 0 };
  }
  const guestHash = hashGuestToken(guestRawToken);
  const guestCart = await prisma.cart.findFirst({
    where: { guestTokenHash: guestHash, status: CartStatus.ACTIVE },
    include: { items: { where: { savedForLater: false } } },
  });
  if (!guestCart?.items.length) {
    return { merged: false, removed: 0 };
  }

  let customerCart = await prisma.cart.findFirst({
    where: { customerId, status: CartStatus.ACTIVE },
  });
  if (!customerCart) {
    customerCart = await prisma.cart.create({
      data: { customerId, status: CartStatus.ACTIVE, couponCode: guestCart.couponCode },
    });
  } else if (!customerCart.couponCode && guestCart.couponCode) {
    await prisma.cart.update({
      where: { id: customerCart.id },
      data: { couponCode: guestCart.couponCode },
    });
  }

  let removed = 0;
  for (const item of guestCart.items) {
    const variant = await prisma.productVariant.findFirst({
      where: { id: item.variantId, deletedAt: null, isActive: true },
      include: { product: true },
    });
    if (
      !variant ||
      variant.product.deletedAt ||
      variant.product.status !== ProductStatus.PUBLISHED
    ) {
      removed += 1;
      continue;
    }
    const available = availableToSell(variant.onHand, variant.reserved);
    let qty = item.quantity;
    if (!variant.product.allowBackorder && available < qty) {
      qty = available;
      if (qty <= 0) {
        removed += 1;
        continue;
      }
    }
    const existing = await prisma.cartItem.findFirst({
      where: { cartId: customerCart.id, variantId: item.variantId, savedForLater: false },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + qty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: customerCart.id,
          variantId: item.variantId,
          quantity: qty,
          savedForLater: false,
        },
      });
    }
  }

  await prisma.cart.update({
    where: { id: guestCart.id },
    data: { status: CartStatus.ABANDONED },
  });

  return { merged: true, removed };
}
