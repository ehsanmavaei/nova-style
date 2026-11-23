import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { createManualPhoneOrder } from "@/server/orders/manual-phone-order";
import { t } from "@/lib/i18n";

const manualSchema = z.object({
  phone: z.string().min(10).max(15),
  recipientName: z.string().min(2).max(120),
  addressLine: z.string().min(5).max(500),
  provinceName: z.string().min(2).max(80),
  cityName: z.string().min(2).max(80),
  shippingTotal: z.number().int().nonnegative(),
  customerNote: z.string().max(2000).optional(),
  lines: z.array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().positive() })).min(1),
});

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("orders.read");
  if (!guard.ok) return guard.response;
  const url = new URL(req.url);
  const needsManual = url.searchParams.get("needsManual") === "1";
  const items = await prisma.order.findMany({
    where: needsManual ? { needsManualAction: true } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      number: true,
      phone: true,
      status: true,
      grandTotal: true,
      needsManualAction: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("orders.create");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = manualSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const order = await createManualPhoneOrder(guard.staff.id, parsed.data);
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 409 });
  }
});
