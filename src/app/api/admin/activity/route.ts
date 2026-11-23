import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("activity.read");
  if (!guard.ok) return guard.response;
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get("pageSize") ?? "20") || 20));
  const entityType = url.searchParams.get("entityType") ?? undefined;
  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where: entityType ? { entityType } : undefined,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { staff: { select: { id: true, name: true, phone: true } } },
    }),
    prisma.activityLog.count({ where: entityType ? { entityType } : undefined }),
  ]);
  return NextResponse.json({ items, page, pageSize, total, pages: Math.ceil(total / pageSize) });
});
