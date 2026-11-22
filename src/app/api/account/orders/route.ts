import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const items = await prisma.order.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      status: true,
      grandTotal: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ items });
});
