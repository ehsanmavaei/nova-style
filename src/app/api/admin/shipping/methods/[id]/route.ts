import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { upsertShippingMethodFaTranslation } from "@/server/content/sync-fa";
import { simpleNameEnSchema } from "@/lib/admin/locale-payload";
import { syncShippingMethodEnTranslation } from "@/server/content/sync-en";
import { logActivity } from "@/server/activity/write";

const schema = z.object({
  name: z.string().min(1).max(200),
  isActive: z.boolean().optional(),
  en: simpleNameEnSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("shipping.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  const item = await prisma.shippingMethod.findUnique({ where: { id }, include: { translations: true } });
  if (!item) return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("shipping.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  try {
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.shippingMethod.update({
        where: { id },
        data: {
          name: parsed.data.name.trim(),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        },
      });
      await upsertShippingMethodFaTranslation(tx, updated);
      if (parsed.data.en !== undefined) {
        await syncShippingMethodEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    await logActivity({
      staffId: guard.staff.id,
      action: "update",
      entityType: "shipping_method",
      entityId: id,
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});