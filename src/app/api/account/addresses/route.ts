import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const createSchema = z.object({
  title: z.string().min(1).max(80),
  recipientName: z.string().min(2).max(120),
  phone: z.string().min(10).max(15),
  provinceId: z.string().uuid(),
  cityId: z.string().uuid(),
  line: z.string().min(5).max(500),
  postalCode: z.string().max(20).optional(),
});

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const items = await prisma.address.findMany({
    where: { customerId: customer.id, deletedAt: null },
    orderBy: [{ isDefault: "desc" }, { title: "asc" }],
    include: { province: true, city: true },
  });
  return NextResponse.json({ items });
});

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const defaultCount = await prisma.address.count({
    where: { customerId: customer.id, deletedAt: null, isDefault: true },
  });
  const makeDefault = defaultCount === 0;
  const item = await prisma.$transaction(async (tx) => {
    if (makeDefault) {
      await tx.address.updateMany({
        where: { customerId: customer.id, deletedAt: null },
        data: { isDefault: false },
      });
    }
    return tx.address.create({
      data: {
        customerId: customer.id,
        title: parsed.data.title,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        provinceId: parsed.data.provinceId,
        cityId: parsed.data.cityId,
        line: parsed.data.line,
        postalCode: parsed.data.postalCode?.trim() || null,
        isDefault: makeDefault,
      },
      include: { province: true, city: true },
    });
  });
  return NextResponse.json({ item });
});
