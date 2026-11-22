import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const patchSchema = z.object({
  title: z.string().min(1).max(80).optional(),
  recipientName: z.string().min(2).max(120).optional(),
  phone: z.string().min(10).max(15).optional(),
  provinceId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  line: z.string().min(5).max(500).optional(),
  postalCode: z.string().max(20).nullable().optional(),
  isDefault: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export const PATCH = storefrontRoute(async (req: Request, { params }: Params): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const existing = await prisma.address.findFirst({
    where: { id, customerId: customer.id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: t("checkout.errors.addressNotFound") }, { status: 404 });
  }
  const item = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.address.updateMany({
        where: { customerId: customer.id, deletedAt: null },
        data: { isDefault: false },
      });
    }
    return tx.address.update({
      where: { id },
      data: {
        title: parsed.data.title,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        provinceId: parsed.data.provinceId,
        cityId: parsed.data.cityId,
        line: parsed.data.line,
        postalCode:
          parsed.data.postalCode === undefined
            ? undefined
            : parsed.data.postalCode?.trim() || null,
        isDefault: parsed.data.isDefault,
      },
      include: { province: true, city: true },
    });
  });
  return NextResponse.json({ item });
});

export const DELETE = storefrontRoute(async (_req: Request, { params }: Params): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const { id } = await params;
  const existing = await prisma.address.findFirst({
    where: { id, customerId: customer.id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: t("checkout.errors.addressNotFound") }, { status: 404 });
  }
  await prisma.address.update({
    where: { id },
    data: { deletedAt: new Date(), isDefault: false },
  });
  return NextResponse.json({ ok: true });
});
