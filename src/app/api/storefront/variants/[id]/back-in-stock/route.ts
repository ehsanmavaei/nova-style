import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { IR_MOBILE_REGEX, normalizeIrMobile } from "@/lib/validation/phone";
import { t } from "@/lib/i18n";

const schema = z.object({
  phone: z.string().transform(normalizeIrMobile).refine((v) => IR_MOBILE_REGEX.test(v), t("validation.phoneInvalid")),
});

type Ctx = { params: Promise<{ id: string }> };

export const POST = storefrontRoute(async (req: Request, ctx: Ctx): Promise<NextResponse> => {
  const { id: variantId } = await ctx.params;
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, deletedAt: null, isActive: true },
    select: { id: true },
  });
  if (!variant) {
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
  const customer = await getCurrentCustomer();
  const existing = await prisma.backInStockSubscription.findFirst({
    where: { variantId, phone: parsed.data.phone, notifiedAt: null },
  });
  if (existing) {
    return NextResponse.json({ ok: true, id: existing.id });
  }
  const row = await prisma.backInStockSubscription.create({
    data: {
      variantId,
      phone: parsed.data.phone,
      customerId: customer?.id ?? null,
    },
  });
  return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
});
