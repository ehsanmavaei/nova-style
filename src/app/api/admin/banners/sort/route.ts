import { adminRoute } from "@/lib/api/admin-route";
import { BannerPlacement } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { revalidateBannersStorefront } from "@/server/cache/invalidate-banners";
import { t } from "@/lib/i18n";

const schema = z.object({
  placement: z.nativeEnum(BannerPlacement),
  orderedIds: z.array(z.string().uuid()).min(1),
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
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const { placement, orderedIds } = parsed.data;
  await prisma.$transaction(
    orderedIds.map((id, sortOrder) =>
      prisma.banner.updateMany({
        where: { id, placement },
        data: { sortOrder },
      }),
    ),
  );
  revalidateBannersStorefront();
  return NextResponse.json({ ok: true });
});