import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

export const GET = adminRoute(async () => {
  const guard = await requireStaff("payments.read");
  if (!guard.ok) return guard.response;
  const items = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { order: { select: { number: true, phone: true, status: true } } },
  });
  return NextResponse.json({ items });
});
