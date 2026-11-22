import { storefrontRoute } from "@/lib/api/storefront-route";
import { QuestionStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { submitProductQuestion } from "@/server/questions/submit-question";
import { t } from "@/lib/i18n";

const postSchema = z.object({
  authorName: z.string().min(2).max(120),
  body: z.string().min(3).max(2000),
});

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
  const items = await prisma.question.findMany({
    where: { productId: product.id, status: QuestionStatus.APPROVED },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      authorName: true,
      body: true,
      answer: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ items });
});

export const POST = storefrontRoute(async (req: Request, ctx: Ctx): Promise<NextResponse> => {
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
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const customer = await getCurrentCustomer();
  try {
    const created = await submitProductQuestion({
      productId: product.id,
      customerId: customer?.id,
      authorName: parsed.data.authorName,
      body: parsed.data.body,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    const code = e instanceof Error ? e.message : "question_failed";
    if (code === "invalid_body" || code === "invalid_author") {
      return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});
