import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("orders.read");
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const item = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: true,
      statusEvents: { orderBy: { createdAt: "desc" } },
      notes: { include: { staff: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      returnRequests: { include: { items: true } },
      refunds: true,
    },
  });
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ item });
});
