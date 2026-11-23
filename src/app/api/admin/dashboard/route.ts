import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { getDashboardSnapshot } from "@/server/reports/sales";

export const GET = adminRoute(async () => {
  const guard = await requireStaff("orders.read");
  if (!guard.ok) return guard.response;
  const [needsManual, pendingPayment, snapshot] = await Promise.all([
    prisma.order.count({ where: { needsManualAction: true } }),
    prisma.order.count({ where: { status: OrderStatus.PENDING_PAYMENT } }),
    getDashboardSnapshot(),
  ]);
  const manualOrders = await prisma.order.findMany({
    where: { needsManualAction: true },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, number: true, phone: true, status: true, manualActionNote: true, createdAt: true },
  });
  return NextResponse.json({
    counts: { needsManual, pendingPayment },
    ...snapshot,
    manualOrders,
  });
});
