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

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  subtitle: z.string().max(300).optional().nullable(),
  ctaLabel: z.string().max(80).optional().nullable(),
  imageKey: z.string().min(1).max(500).optional(),
  mobileImageKey: z.string().max(500).optional().nullable(),
  link: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
  placement: z.nativeEnum(BannerPlacement).optional(),
  en: bannerEnPayloadSchema,
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  if (parsed.data.link !== undefined && parsed.data.link) {
    const href = parsed.data.link.trim();
    if (!isValidMenuHref(href)) {
      return NextResponse.json({ code: "admin_content_menus_errors_invalidHref" }, { status: 400 });
    }
  }
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.banner.update({
        where: { id },
        data: {
          ...(parsed.data.title !== undefined ? { title: parsed.data.title.trim() } : {}),
          ...(parsed.data.subtitle !== undefined ? { subtitle: parsed.data.subtitle?.trim() || null } : {}),
          ...(parsed.data.ctaLabel !== undefined ? { ctaLabel: parsed.data.ctaLabel?.trim() || null } : {}),
          ...(parsed.data.imageKey !== undefined ? { imageKey: parsed.data.imageKey.trim() } : {}),
          ...(parsed.data.mobileImageKey !== undefined
            ? { mobileImageKey: parsed.data.mobileImageKey?.trim() || null }
            : {}),
          ...(parsed.data.link !== undefined ? { link: parsed.data.link?.trim() || null } : {}),
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
          ...(parsed.data.startsAt !== undefined
            ? { startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null }
            : {}),
          ...(parsed.data.endsAt !== undefined
            ? { endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }
            : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          ...(parsed.data.placement !== undefined ? { placement: parsed.data.placement } : {}),
        },
      });
      await syncBannerPrimaryFromBase(tx, localeMode, updated);
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await syncBannerEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    revalidateBannersStorefront();
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    await prisma.banner.delete({ where: { id } });
    revalidateBannersStorefront();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});
