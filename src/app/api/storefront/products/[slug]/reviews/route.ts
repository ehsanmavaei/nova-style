import { storefrontRoute } from "@/lib/api/storefront-route";
import { ReviewStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

type Ctx = { params: Promise<{ slug: string }> };

export const GET = storefrontRoute(async (_req: Request, ctx: Ctx): Promise<NextResponse> => {
  const { slug } = await ctx.params;
  const product = await prisma.product.findFirst({
    where: { slug, deletedAt: null, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  const items = await prisma.review.findMany({
    where: { productId: product.id, status: ReviewStatus.APPROVED },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      rating: true,
      title: true,
      body: true,
      createdAt: true,
      orderItemId: true,
      customer: { select: { firstName: true, lastName: true } },
    },
  });
  return NextResponse.json({
    items: items.map((r) => ({
      ...r,
      verifiedPurchase: Boolean(r.orderItemId),
      authorLabel: [r.customer.firstName, r.customer.lastName].filter(Boolean).join(" ") || t("reviews.anonymous"),
    })),
  });
});
