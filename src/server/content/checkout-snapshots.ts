import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { groupProductTranslations, localizeProductText } from "./product";
import { groupTranslationsByParent, mergedTextField } from "./entity-merge";
import { translationLocalesForQuery } from "./translation-locales";

function trWhere(locale: ShopLocale, contentPrimary: ShopLocale) {
  return { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } };
}

export async function localizedProductName(productId: string, locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const row = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      slug: true,
      name: true,
      shortDescription: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
      normalizedName: true,
      translations: trWhere(locale, contentPrimary),
    },
  });
  if (!row) return "";
  const grouped = groupProductTranslations(
    row.translations.map((t) => ({ ...t, productId: row.id })),
    locale,
    contentPrimary,
  );
  return localizeProductText(row.slug, locale, grouped.get(row.id), row, contentPrimary).name;
}

export async function localizedVariantLabel(variantId: string, locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: {
      values: {
        include: {
          attributeValue: {
            include: {
              translations: trWhere(locale, contentPrimary),
            },
          },
        },
      },
    },
  });
  if (!variant) return "";
  const parts = variant.values.map((vv) => {
    const grouped = groupTranslationsByParent(
      vv.attributeValue.translations.map((t) => ({ ...t, attributeValueId: vv.attributeValue.id })),
      "attributeValueId",
      locale,
      contentPrimary,
    ).get(vv.attributeValue.id);
    return (
      mergedTextField(
        locale,
        contentPrimary,
        grouped?.primary?.value,
        grouped?.active?.value,
        grouped?.alternate?.value,
        vv.attributeValue.value,
      ) ?? vv.attributeValue.value
    );
  });
  return parts.join(" / ") || variant.sku;
}

function localizedEntityName(
  locale: ShopLocale,
  contentPrimary: ShopLocale,
  translations: Array<{ locale: ShopLocale; name: string } & Record<string, string>>,
  parentKey: string,
  parentId: string,
  legacyName: string,
): string {
  const grouped = groupTranslationsByParent(
    translations.map((t) => ({ ...t, [parentKey]: parentId })),
    parentKey as keyof (typeof translations)[number],
    locale,
    contentPrimary,
  ).get(parentId);
  return (
    mergedTextField(
      locale,
      contentPrimary,
      grouped?.primary?.name,
      grouped?.active?.name,
      grouped?.alternate?.name,
      legacyName,
    ) ?? legacyName
  );
}

export async function localizedShippingMethodName(methodId: string, locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const method = await prisma.shippingMethod.findUnique({
    where: { id: methodId },
    include: { translations: trWhere(locale, contentPrimary) },
  });
  if (!method) return "";
  return localizedEntityName(
    locale,
    contentPrimary,
    method.translations.map((t) => ({ ...t, methodId: method.id })),
    "methodId",
    method.id,
    method.name,
  );
}

export async function localizedShippingZoneName(zoneId: string, locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const zone = await prisma.shippingZone.findUnique({
    where: { id: zoneId },
    include: { translations: trWhere(locale, contentPrimary) },
  });
  if (!zone) return "";
  return localizedEntityName(
    locale,
    contentPrimary,
    zone.translations.map((t) => ({ ...t, zoneId: zone.id })),
    "zoneId",
    zone.id,
    zone.name,
  );
}

export async function localizedDiscountName(discountId: string, locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const discount = await prisma.discount.findUnique({
    where: { id: discountId },
    include: { translations: trWhere(locale, contentPrimary) },
  });
  if (!discount) return "";
  return localizedEntityName(
    locale,
    contentPrimary,
    discount.translations.map((t) => ({ ...t, discountId: discount.id })),
    "discountId",
    discount.id,
    discount.name,
  );
}

export async function localizedGeoName(
  kind: "province" | "city",
  id: string,
  locale: ShopLocale,
): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  if (kind === "province") {
    const row = await prisma.province.findUnique({
      where: { id },
      include: { translations: trWhere(locale, contentPrimary) },
    });
    if (!row) return "";
    return localizedEntityName(
      locale,
      contentPrimary,
      row.translations.map((t) => ({ ...t, provinceId: row.id })),
      "provinceId",
      row.id,
      row.name,
    );
  }

  const row = await prisma.city.findUnique({
    where: { id },
    include: { translations: trWhere(locale, contentPrimary) },
  });
  if (!row) return "";
  return localizedEntityName(
    locale,
    contentPrimary,
    row.translations.map((t) => ({ ...t, cityId: row.id })),
    "cityId",
    row.id,
    row.name,
  );
}