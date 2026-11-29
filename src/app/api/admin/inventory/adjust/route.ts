import { adminRoute } from "@/lib/api/admin-route";
import { StockLogReason } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { adjustVariantStock } from "@/server/inventory/adjust-stock";
import { prisma } from "@/server/db/prisma";

const schema = z.object({
  variantId: z.string().uuid(),
  newOnHand: z.number().int().min(0),
  reason: z.nativeEnum(StockLogReason),
  note: z.string().min(2).max(500),
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("inventory.adjust");
  if (!guard.ok) {
    return guard.response;
  }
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
  const allowed = [
    StockLogReason.MANUAL,
    StockLogReason.RESTOCK,
    StockLogReason.DAMAGE,
  ] as const;
  if (!allowed.includes(parsed.data.reason as (typeof allowed)[number])) {
    return NextResponse.json({ code: "inventory_reason_not_allowed" }, { status: 400 });
  }
  try {
    const before = await prisma.productVariant.findUnique({
      where: { id: parsed.data.variantId },
      select: { onHand: true },
    });
    const row = await adjustVariantStock({
      variantId: parsed.data.variantId,
      newOnHand: parsed.data.newOnHand,
      reason: parsed.data.reason,
      note: parsed.data.note,
      staffId: guard.staff.id,
    });
    if (before && parsed.data.newOnHand > before.onHand) {
      const { notifyBackInStockSubs } = await import("@/server/inventory/notify-back-in-stock");
      await notifyBackInStockSubs(parsed.data.variantId, before.onHand, parsed.data.newOnHand);
    }
    return NextResponse.json({ item: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "adjust_failed";
    if (code === "variant_not_found") {
      return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
    }
    return NextResponse.json({ code: "generic" }, { status: 400 });
  }
});
