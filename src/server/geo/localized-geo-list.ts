import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField } from "@/server/content/entity-merge";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { prismaTranslationWhere } from "@/server/content/translation-locales";

export async function listLocalizedProvinces(locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.province.findMany({
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  return rows.map((p) => {
    const bucket = groupTranslationsByParent(
      p.translations.map((t) => ({ ...t, provinceId: p.id })),
      "provinceId",
      locale,
      contentPrimary,
    ).get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      name:
        mergedTextField(
          locale,
          contentPrimary,
          bucket?.primary?.name,
          bucket?.active?.name,
          bucket?.alternate?.name,
          p.name,
        ) ?? p.name,
    };
  });
}

export async function listLocalizedCities(provinceId: string, locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.city.findMany({
    where: { provinceId },
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  return rows.map((c) => {
    const bucket = groupTranslationsByParent(
      c.translations.map((t) => ({ ...t, cityId: c.id })),
      "cityId",
      locale,
      contentPrimary,
    ).get(c.id);
    return {
      id: c.id,
      slug: c.slug,
      name:
        mergedTextField(
          locale,
          contentPrimary,
          bucket?.primary?.name,
          bucket?.active?.name,
          bucket?.alternate?.name,
          c.name,
        ) ?? c.name,
    };
  });
}