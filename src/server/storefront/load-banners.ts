import { unstable_cache } from "next/cache";
import type { BannerPlacement } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { mapBannersForStorefront } from "@/server/content/banner-map";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

async function loadActiveBannersUncached(placement: BannerPlacement, locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const now = new Date();
  const rows = await prisma.banner.findMany({
    where: {
      placement,
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { sortOrder: "asc" },
    include: { translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  return mapBannersForStorefront(rows, locale, contentPrimary);
}

export function loadActiveBanners(placement: BannerPlacement, locale?: ShopLocale) {
  const loc = locale ?? getActiveLocale();
  if (process.env.VITEST === "true") return loadActiveBannersUncached(placement, loc);
  return unstable_cache(
    () => loadActiveBannersUncached(placement, loc),
    ["active-banners-v2", placement, loc],
    { revalidate: 300, tags: ["banners"] },
  )();
}
