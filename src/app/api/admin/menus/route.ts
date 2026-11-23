import { adminRoute } from "@/lib/api/admin-route";
import { MenuLocation } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { revalidateStoreShell } from "@/server/cache/invalidate-store-shell";
import { t } from "@/lib/i18n";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  location: z.nativeEnum(MenuLocation),
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.menu.findMany({
    orderBy: { name: "asc" },
    include: {
      items: {
        where: { parentId: null },
        orderBy: { sortOrder: "asc" },
        include: { children: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const item = await prisma.menu.create({
    data: {
      name: parsed.data.name.trim(),
      location: parsed.data.location,
    },
  });
  revalidateStoreShell();
  return NextResponse.json({ item }, { status: 201 });
});
