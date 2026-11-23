import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { RefundKind } from "@prisma/client";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { createOrderRefund } from "@/server/orders/refund-order";
import { t } from "@/lib/i18n";

const schema = z.object({
  amount: z.number().int().positive(),
  kind: z.nativeEnum(RefundKind),
  reason: z.string().max(500).optional(),
  restock: z.boolean(),
});

type Params = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("orders.refund");
  if (!guard.ok) return guard.response;
  const { id } = await params;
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
    await createOrderRefund({
      orderId: id,
      staffId: guard.staff.id,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 409 });
  }
});
