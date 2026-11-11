import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";

export async function GET(req: Request): Promise<NextResponse> {
  const guard = await requireStaff("inventory.read");
  if (!guard.ok) {
    return guard.response;
  }
  const url = new URL(req.url);
  const variantId = url.searchParams.get("variantId") ?? undefined;
  const items = await prisma.stockLog.findMany({
    where: variantId ? { variantId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      variant: { select: { sku: true, product: { select: { name: true } } } },
      staff: { select: { name: true } },
    },
  });
  return NextResponse.json({ items });
}
