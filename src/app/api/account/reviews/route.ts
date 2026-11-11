import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export async function GET(): Promise<NextResponse> {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const items = await prisma.review.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { name: true, slug: true } },
    },
  });
  return NextResponse.json({ items });
}
