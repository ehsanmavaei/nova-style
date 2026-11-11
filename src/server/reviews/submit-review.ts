import { OrderStatus, ReviewStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

const PAID_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

export async function submitProductReview(input: {
  customerId: string;
  productId: string;
  rating: number;
  title?: string;
  body?: string;
  imageKeys?: string[];
}) {
  if (input.rating < 1 || input.rating > 5) throw new Error("invalid_rating");
  const verifiedItem = await prisma.orderItem.findFirst({
    where: {
      productId: input.productId,
      order: {
        customerId: input.customerId,
        status: { in: PAID_STATUSES },
      },
    },
    orderBy: { id: "desc" },
  });
  const existing = await prisma.review.findFirst({
    where: { customerId: input.customerId, productId: input.productId },
  });
  if (existing) throw new Error("already_reviewed");
  const review = await prisma.review.create({
    data: {
      productId: input.productId,
      customerId: input.customerId,
      orderItemId: verifiedItem?.id ?? null,
      rating: input.rating,
      title: input.title?.trim() || null,
      body: input.body?.trim() || null,
      status: ReviewStatus.PENDING,
      images: input.imageKeys?.length
        ? { create: input.imageKeys.map((imageKey) => ({ imageKey })) }
        : undefined,
    },
  });
  return { id: review.id, verifiedPurchase: Boolean(verifiedItem) };
}
