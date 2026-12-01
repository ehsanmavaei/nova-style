import { adminRoute } from "@/lib/api/admin-route";
import { BannerPlacement } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { revalidateBannersStorefront } from "@/server/cache/invalidate-banners";
import { isValidMenuHref } from "@/lib/admin/menu-href";
import { bannerEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncBannerEnTranslation } from "@/server/content/sync-en";
import { allowsSecondaryLocaleSync, syncBannerPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";

const upsertSchema = z.object({
  title: z.string().min(1).max(200),
  subtitle: z.string().max(300).optional().nullable(),
  ctaLabel: z.string().max(80).optional().nullable(),
  imageKey: z.string().min(1).max(500),
  mobileImageKey: z.string().max(500).optional(),
  link: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
  placement: z.nativeEnum(BannerPlacement),
  en: bannerEnPayloadSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.banner.findMany({
    orderBy: { sortOrder: "asc" },
    include: { translations: true },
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
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const link = parsed.data.link?.trim() || null;
  if (link && !isValidMenuHref(link)) {
    return NextResponse.json({ code: "admin_content_menus_errors_invalidHref" }, { status: 400 });
  }
  const localeMode = await getLocaleMode();
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.banner.create({
      data: {
        title: parsed.data.title.trim(),
        subtitle: parsed.data.subtitle?.trim() || null,
        ctaLabel: parsed.data.ctaLabel?.trim() || null,
        imageKey: parsed.data.imageKey.trim(),
        mobileImageKey: parsed.data.mobileImageKey?.trim() || null,
        link,
        sortOrder: parsed.data.sortOrder ?? 0,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
        isActive: parsed.data.isActive ?? true,
        placement: parsed.data.placement,
      },
    });
    await syncBannerPrimaryFromBase(tx, localeMode, created);
    if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
      await syncBannerEnTranslation(tx, created.id, parsed.data.en);
    }
    return created;
  });
  revalidateBannersStorefront();
  return NextResponse.json({ item }, { status: 201 });
});
