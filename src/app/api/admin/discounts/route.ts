import { adminRoute } from "@/lib/api/admin-route";
import { DiscountAppliesTo, DiscountKind } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { upsertDiscountFaTranslation } from "@/server/content/sync-fa";
import { simpleNameEnSchema } from "@/lib/admin/locale-payload";
import { syncDiscountEnTranslation } from "@/server/content/sync-en";
import { logActivity } from "@/server/activity/write";

const createSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(80).optional().nullable(),
  kind: z.nativeEnum(DiscountKind),
  value: z.number().int().positive(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isActive: z.boolean().optional(),
  en: simpleNameEnSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("discounts.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.discount.findMany({ orderBy: { startsAt: "desc" } });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("discounts.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.discount.create({
      data: {
        name: parsed.data.name.trim(),
        code: parsed.data.code?.trim() || null,
        kind: parsed.data.kind,
        value: parsed.data.value,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: new Date(parsed.data.endsAt),
        isActive: parsed.data.isActive ?? true,
        appliesTo: DiscountAppliesTo.ALL,
      },
    });
    await upsertDiscountFaTranslation(tx, created);
    if (parsed.data.en !== undefined) {
      await syncDiscountEnTranslation(tx, created.id, parsed.data.en);
    }
    return created;
  });
  await logActivity({
    staffId: guard.staff.id,
    action: "create",
    entityType: "discount",
    entityId: item.id,
  });
  return NextResponse.json({ item }, { status: 201 });
});