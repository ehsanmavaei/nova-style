import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { submitProductReview } from "@/server/reviews/submit-review";
import { t } from "@/lib/i18n";

const schema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(5000).optional(),
  imageKeys: z.array(z.string().min(3).max(200)).max(4).optional(),
});

type Ctx = { params: Promise<{ slug: string }> };

export const POST = storefrontRoute(async (req: Request, ctx: Ctx): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const { slug } = await ctx.params;
  const product = await prisma.product.findFirst({
    where: { slug, deletedAt: null, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const result = await submitProductReview({
      customerId: customer.id,
      productId: product.id,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      imageKeys: parsed.data.imageKeys,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    const code = e instanceof Error ? e.message : "review_failed";
    if (code === "already_reviewed") {
      return NextResponse.json({ error: t("reviews.errors.alreadyReviewed") }, { status: 409 });
    }
    if (code === "invalid_rating") {
      return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});
