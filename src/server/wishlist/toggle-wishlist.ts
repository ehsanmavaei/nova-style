import { prisma } from "@/server/db/prisma";

export async function addWishlistItem(customerId: string, variantId: string) {
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, deletedAt: null, isActive: true },
  });
  if (!variant) throw new Error("not_found");
  const existing = await prisma.wishlistItem.findFirst({
    where: { customerId, variantId, productId: variant.productId },
  });
  if (existing) return { ok: true };
  await prisma.wishlistItem.create({
    data: { customerId, variantId, productId: variant.productId },
  });
  return { ok: true };
}

export async function removeWishlistItem(customerId: string, variantId: string) {
  await prisma.wishlistItem.deleteMany({ where: { customerId, variantId } });
  return { ok: true };
}
