import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";

export async function GET(): Promise<NextResponse> {
  const items = await prisma.province.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  return NextResponse.json({ items });
}
