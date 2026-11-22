import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { customerCreateReturn } from "@/server/orders/return-request";
import { t } from "@/lib/i18n";

const schema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().max(500).optional(),
  customerNote: z.string().max(2000).optional(),
  items: z.array(z.object({ orderItemId: z.string().uuid(), quantity: z.number().int().positive() })).min(1),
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
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const created = await customerCreateReturn({
      customerId: customer.id,
      orderId: parsed.data.orderId,
      reason: parsed.data.reason,
      customerNote: parsed.data.customerNote,
      orderItemIds: parsed.data.items,
    });
    return NextResponse.json(created);
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 409 });
  }
});
