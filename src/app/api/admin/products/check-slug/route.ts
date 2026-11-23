import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { isValidProductSlug } from "@/lib/catalog/product-slug";

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const url = new URL(req.url);
  const slug = (url.searchParams.get("slug") ?? "").trim();
  const excludeId = url.searchParams.get("excludeId")?.trim() || undefined;

  if (!slug) {
    return NextResponse.json({ valid: false, available: false });
  }
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ valid: false, available: false });
  }

  const existing = await prisma.product.findFirst({
    where: {
      slug,
      deletedAt: null,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  return NextResponse.json({ valid: true, available: !existing });
});