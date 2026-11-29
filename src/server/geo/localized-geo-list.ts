import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "@/server/content/entity-merge";
import { prisma } from "@/server/db/prisma";

const trLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

export async function listLocalizedProvinces(locale: ShopLocale) {
  const rows = await prisma.province.findMany({
    orderBy: { name: "asc" },
    select: { id: true, slug: true, translations: trLocales(locale) },
  });
  return rows.map((p) => {
    const bucket = groupTranslationsByParent(
      p.translations.map((t) => ({ ...t, provinceId: p.id })),
      "provinceId",
      locale,
    ).get(p.id);
    const fa = requireFaRow(bucket, "province");
    const active = locale === "fa" ? fa : bucket?.active;
    return {
      id: p.id,
      slug: p.slug,
      name: mergedTextField(locale, fa.name, active?.name) ?? fa.name,
    };
  });
}

export async function listLocalizedCities(provinceId: string, locale: ShopLocale) {
  const rows = await prisma.city.findMany({
    where: { provinceId },
    orderBy: { name: "asc" },
    select: { id: true, slug: true, translations: trLocales(locale) },
  });
  return rows.map((c) => {
    const bucket = groupTranslationsByParent(
      c.translations.map((t) => ({ ...t, cityId: c.id })),
      "cityId",
      locale,
    ).get(c.id);
    const fa = requireFaRow(bucket, "city");
    const active = locale === "fa" ? fa : bucket?.active;
    return {
      id: c.id,
      slug: c.slug,
      name: mergedTextField(locale, fa.name, active?.name) ?? fa.name,
    };
  });
}