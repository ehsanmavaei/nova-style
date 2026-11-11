import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

export async function GET(): Promise<NextResponse> {
  const guard = await requireStaff("returns.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      order: { select: { number: true } },
      customer: { select: { phone: true } },
    },
  });
  return NextResponse.json({ items });
}
