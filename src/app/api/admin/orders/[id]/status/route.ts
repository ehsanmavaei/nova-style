import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { changeOrderStatus } from "@/server/orders/order-status";
import { OrderStatusError } from "@/server/orders/order-status-error";
import { t } from "@/lib/i18n";

const schema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(500).optional(),
  trackingCode: z.string().max(80).optional(),
});

type Params = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("orders.write");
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
    const item = await changeOrderStatus({
      orderId: id,
      toStatus: parsed.data.status,
      staffId: guard.staff.id,
      note: parsed.data.note,
      trackingCode: parsed.data.trackingCode,
    });
    return NextResponse.json({ item });
  } catch (e) {
    if (e instanceof OrderStatusError) {
      return NextResponse.json({ error: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
