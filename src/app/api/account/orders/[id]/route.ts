import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

type Ctx = { params: Promise<{ id: string }> };

export const GET = storefrontRoute(async (_req: Request, ctx: Ctx): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const { id } = await ctx.params;
  const order = await prisma.order.findFirst({
    where: { id, customerId: customer.id },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  return NextResponse.json({ order });
});
