import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { revalidateCategoryStorefront } from "@/server/cache/invalidate-categories";

const schema = z.object({
  order: z.array(z.string().uuid()).min(1),
});

export const PATCH = adminRoute(async (req: Request) => {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }

  const ids = parsed.data.order;
  const existing = await prisma.category.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true },
  });
  if (existing.length !== ids.length) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 400 });
  }

  await prisma.$transaction(
    ids.map((id, index) =>
      prisma.category.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  revalidateCategoryStorefront();
  return NextResponse.json({ ok: true });
});