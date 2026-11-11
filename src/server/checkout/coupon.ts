import { DiscountAppliesTo, DiscountKind, ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type CouponValidation = {
  code: string;
  discountId: string;
  discountAmount: number;
  freeShipping: boolean;
};

export class CouponError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function validateCartCoupon(
  code: string,
  customerId: string,
  subtotal: number,
  lineProductIds: string[],
  lineCategoryIds: string[],
): Promise<CouponValidation> {
  const normalized = code.trim().toUpperCase();
  if (normalized.length < 2) {
    throw new CouponError("invalid_code");
  }
  const discount = await prisma.discount.findFirst({
    where: { code: normalized, isActive: true, isAutomatic: false },
    include: { targets: true, redemptions: { where: { customerId } } },
  });
  if (!discount) {
    throw new CouponError("not_found");
  }
  const now = new Date();
  if (now < discount.startsAt || now > discount.endsAt) {
    throw new CouponError("expired");
  }
  if (discount.usageLimitTotal != null && discount.usedCount >= discount.usageLimitTotal) {
    throw new CouponError("limit_total");
  }
  if (
    discount.usageLimitPerCustomer != null &&
    discount.redemptions.length >= discount.usageLimitPerCustomer
  ) {
    throw new CouponError("limit_customer");
  }
  if (subtotal < discount.minOrderAmount) {
    throw new CouponError("min_order");
  }
  if (discount.appliesTo === DiscountAppliesTo.CATEGORIES) {
    const allowed = new Set(discount.targets.map((t) => t.categoryId).filter(Boolean));
    const ok = lineCategoryIds.some((id) => allowed.has(id));
    if (!ok) throw new CouponError("not_applicable");
  }
  if (discount.appliesTo === DiscountAppliesTo.PRODUCTS) {
    const allowed = new Set(discount.targets.map((t) => t.productId).filter(Boolean));
    const ok = lineProductIds.some((id) => allowed.has(id));
    if (!ok) throw new CouponError("not_applicable");
  }

  let discountAmount = 0;
  let freeShipping = false;
  if (discount.kind === DiscountKind.FREE_SHIPPING) {
    freeShipping = true;
  } else if (discount.kind === DiscountKind.PERCENT) {
    discountAmount = Math.floor((subtotal * discount.value) / 100);
  } else if (discount.kind === DiscountKind.FIXED) {
    discountAmount = discount.value;
  }
  if (discount.maxDiscountAmount != null) {
    discountAmount = Math.min(discountAmount, discount.maxDiscountAmount);
  }
  discountAmount = Math.min(discountAmount, subtotal);

  return {
    code: normalized,
    discountId: discount.id,
    discountAmount,
    freeShipping,
  };
}

export async function couponLineContext(variantIds: string[]) {
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, deletedAt: null },
    include: {
      product: {
        select: {
          id: true,
          status: true,
          deletedAt: true,
          categories: { select: { categoryId: true } },
        },
      },
    },
  });
  const productIds = variants
    .filter((v) => v.product.deletedAt == null && v.product.status === ProductStatus.PUBLISHED)
    .map((v) => v.product.id);
  const categoryIds = variants.flatMap((v) => v.product.categories.map((c) => c.categoryId));
  return { productIds, categoryIds };
}
