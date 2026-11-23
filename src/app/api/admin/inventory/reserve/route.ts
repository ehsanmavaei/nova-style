import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { reserveVariantStock } from "@/server/inventory/reserve-stock";
import { t } from "@/lib/i18n";

const schema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().positive(),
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
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const item = await reserveVariantStock({
      variantId: parsed.data.variantId,
      quantity: parsed.data.quantity,
      note: parsed.data.note,
      staffId: guard.staff.id,
    });
    return NextResponse.json({ item });
  } catch (e) {
    const code = e instanceof Error ? e.message : "reserve_failed";
    if (code === "insufficient_stock") {
      return NextResponse.json({ error: t("inventory.reserve.insufficient") }, { status: 400 });
    }
    if (code === "variant_not_found") {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
});
