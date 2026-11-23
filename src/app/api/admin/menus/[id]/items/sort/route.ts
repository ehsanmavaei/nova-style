import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { revalidateStoreShell } from "@/server/cache/invalidate-store-shell";
import { t } from "@/lib/i18n";

const schema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

type Ctx = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id: menuId } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  await prisma.$transaction(
    parsed.data.orderedIds.map((itemId, index) =>
      prisma.menuItem.updateMany({
        where: { id: itemId, menuId },
        data: { sortOrder: index },
      }),
    ),
  );
  revalidateStoreShell();
  return NextResponse.json({ ok: true });
});
