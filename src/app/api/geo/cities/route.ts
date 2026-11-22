import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export const GET = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const provinceId = new URL(req.url).searchParams.get("provinceId");
  const parsed = z.string().uuid().safeParse(provinceId);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const items = await prisma.city.findMany({
    where: { provinceId: parsed.data },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, provinceId: true },
  });
  return NextResponse.json({ items });
});
