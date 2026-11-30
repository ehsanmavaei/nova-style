import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { groupProductTranslations, localizeProductText } from "./product";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "./entity-merge";

export async function localizedProductName(productId: string, locale: ShopLocale): Promise<string> {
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
      translations: { where: { locale: { in: [locale, "fa"] } } },
    },
  });
  if (!row) return "";
  const grouped = groupProductTranslations(
    row.translations.map((t) => ({ ...t, productId: row.id })),
    locale,
  );
  return localizeProductText(row.slug, locale, grouped.get(row.id), row).name;
}

export async function localizedVariantLabel(variantId: string, locale: ShopLocale): Promise<string> {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: {
      values: {
        include: {
          attributeValue: {
            include: {
              translations: { where: { locale: { in: [locale, "fa"] } } },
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
    ).get(vv.attributeValue.id);
    if (!grouped?.fa) {
      return vv.attributeValue.value;
    }
    const fa = grouped.fa;
    return mergedTextField(locale, fa.value, grouped?.active?.value) ?? fa.value;
  });
  return parts.join(" / ") || variant.sku;
}

export async function localizedShippingMethodName(methodId: string, locale: ShopLocale): Promise<string> {
  const method = await prisma.shippingMethod.findUnique({
    where: { id: methodId },
    include: { translations: { where: { locale: { in: [locale, "fa"] } } } },
  });
  if (!method) return "";
  const grouped = groupTranslationsByParent(
    method.translations.map((t) => ({ ...t, methodId: method.id })),
    "methodId",
    locale,
  ).get(method.id);
  if (!grouped?.fa) {
    return method.name;
  }
  const fa = grouped.fa;
  return mergedTextField(locale, fa.name, grouped?.active?.name) ?? fa.name;
}

export async function localizedShippingZoneName(zoneId: string, locale: ShopLocale): Promise<string> {
  const zone = await prisma.shippingZone.findUnique({
    where: { id: zoneId },
    include: { translations: { where: { locale: { in: [locale, "fa"] } } } },
  });
  if (!zone) return "";
  const grouped = groupTranslationsByParent(
    zone.translations.map((t) => ({ ...t, zoneId: zone.id })),
    "zoneId",
    locale,
  ).get(zone.id);
  if (!grouped?.fa) {
    return zone.name;
  }
  const fa = grouped.fa;
  return mergedTextField(locale, fa.name, grouped?.active?.name) ?? fa.name;
}

export async function localizedDiscountName(discountId: string, locale: ShopLocale): Promise<string> {
  const discount = await prisma.discount.findUnique({
    where: { id: discountId },
    include: { translations: { where: { locale: { in: [locale, "fa"] } } } },
  });
  if (!discount) return "";
  const grouped = groupTranslationsByParent(
    discount.translations.map((t) => ({ ...t, discountId: discount.id })),
    "discountId",
    locale,
  ).get(discount.id);
  if (!grouped?.fa) {
    return discount.name;
  }
  const fa = grouped.fa;
  return mergedTextField(locale, fa.name, grouped?.active?.name) ?? fa.name;
}

export async function localizedGeoName(
  kind: "province" | "city",
  id: string,
  locale: ShopLocale,
): Promise<string> {
  if (kind === "province") {
    const row = await prisma.province.findUnique({
      where: { id },
      include: { translations: { where: { locale: { in: [locale, "fa"] } } } },
    });
    if (!row) return "";
    const grouped = groupTranslationsByParent(
      row.translations.map((t) => ({ ...t, provinceId: row.id })),
      "provinceId",
      locale,
    ).get(row.id);
    if (!grouped?.fa) {
      return row.name;
    }
    const fa = grouped.fa;
    return mergedTextField(locale, fa.name, grouped?.active?.name) ?? fa.name;
  }

  const row = await prisma.city.findUnique({
    where: { id },
    include: { translations: { where: { locale: { in: [locale, "fa"] } } } },
  });
  if (!row) return "";
  const grouped = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, cityId: row.id })),
    "cityId",
    locale,
  ).get(row.id);
  if (!grouped?.fa) {
    return row.name;
  }
  const fa = grouped.fa;
  return mergedTextField(locale, fa.name, grouped?.active?.name) ?? fa.name;
}