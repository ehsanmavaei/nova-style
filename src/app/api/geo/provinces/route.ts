import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const items = await prisma.province.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  return NextResponse.json({ items });
});
