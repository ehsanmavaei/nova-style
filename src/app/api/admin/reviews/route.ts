import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

export const GET = adminRoute(async () => {
  const guard = await requireStaff("reviews.moderate");
  if (!guard.ok) return guard.response;
  const items = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      product: { select: { name: true, slug: true } },
      customer: { select: { phone: true, firstName: true, lastName: true } },
    },
  });
  return NextResponse.json({ items });
});
