import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

export const GET = adminRoute(async () => {
  const guard = await requireStaff("shipping.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.shippingMethod.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
});