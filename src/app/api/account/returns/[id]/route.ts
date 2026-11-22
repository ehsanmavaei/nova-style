import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export const GET = storefrontRoute(async (
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("auth.customer.unauthorized") }, { status: 401 });
  }
  const { id } = await ctx.params;
  const row = await prisma.returnRequest.findFirst({
    where: { id, customerId: customer.id },
    include: { order: { select: { id: true, number: true } } },
  });
  if (!row) {
    return NextResponse.json({ error: t("errors.notFound") }, { status: 404 });
  }
  return NextResponse.json({
    return: {
      id: row.id,
      status: row.status,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
      order: row.order,
    },
  });
});