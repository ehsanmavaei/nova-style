import type { ShopLocale } from "@/i18n/config";
import type { Prisma } from "@prisma/client";
import { groupTranslationsByParent, mergedName, mergedSlug, mergedTextField, requireFaRow } from "./entity-merge";
import { localizeProductText, groupProductTranslations } from "./product";

const translationLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

export const storeProductInclude = (locale: ShopLocale) =>
  ({
    translations: translationLocales(locale),
    brand: {
      select: {
        id: true,
        slug: true,
        name: true,
        translations: translationLocales(locale),
      },
    },
    primaryCategory: {
      select: {
        id: true,
        slug: true,
        name: true,
        translations: translationLocales(locale),
      },
    },
    images: {
      orderBy: { sortOrder: "asc" as const },
      include: { translations: translationLocales(locale) },
    },
    variants: {
      where: { deletedAt: null, isActive: true },
      orderBy: { sortOrder: "asc" as const },
      include: {
        values: {
          include: {
            attributeValue: {
              include: {
                attribute: { include: { translations: translationLocales(locale) } },
                translations: translationLocales(locale),
              },
            },
          },
        },
      },
    },
  }) satisfies Prisma.ProductInclude;

export type RawStoreProduct = Prisma.ProductGetPayload<{ include: ReturnType<typeof storeProductInclude> }>;

function mapNamedEntity(
  baseSlug: string,
  locale: ShopLocale,
  translations: Array<{ locale: ShopLocale; name: string; slug?: string | null }>,
  id: string,
  entityLabel: string,
  legacyName?: string,
) {
  const grouped = groupTranslationsByParent(
    translations.map((t) => ({ ...t, entityId: id })),
    "entityId",
    locale,
  ).get(id);
  const name = mergedName(locale, grouped, entityLabel, legacyName);
  const storefrontSlug = mergedSlug(baseSlug, locale, grouped?.active?.slug ?? null);
  return { id, name, slug: storefrontSlug, sharedSlug: baseSlug };
}

function mapImageAlt(
  locale: ShopLocale,
  image: RawStoreProduct["images"][number],
  productName: string,
): string {
  const grouped = groupTranslationsByParent(
    image.translations.map((t) => ({ ...t, imageId: image.id })),
    "imageId",
    locale,
  ).get(image.id);
  const faAlt = grouped?.fa?.alt ?? image.alt;
  const alt = mergedTextField(locale, faAlt, grouped?.active?.alt) ?? "";
  return alt || productName;
}

export function mapStoreProduct(raw: RawStoreProduct, locale: ShopLocale) {
  const productTrans = groupProductTranslations(
    raw.translations.map((t) => ({ ...t, productId: raw.id })),
    locale,
  );
  const text = localizeProductText(raw.slug, locale, productTrans.get(raw.id), raw);

  const brand = raw.brand
    ? mapNamedEntity(raw.brand.slug, locale, raw.brand.translations, raw.brand.id, "brand", raw.brand.name)
    : null;

  const primaryCategory = raw.primaryCategory
    ? mapNamedEntity(
        raw.primaryCategory.slug,
        locale,
        raw.primaryCategory.translations,
        raw.primaryCategory.id,
        "category",
        raw.primaryCategory.name,
      )
    : null;

  const images = raw.images.map((img) => ({
    id: img.id,
    keyThumb: img.keyThumb,
    keyMd: img.keyMd,
    keyLg: img.keyLg,
    sortOrder: img.sortOrder,
    alt: mapImageAlt(locale, img, text.name),
  }));

  const variants = raw.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    price: v.price,
    salePrice: v.salePrice,
    saleStartsAt: v.saleStartsAt,
    saleEndsAt: v.saleEndsAt,
    onHand: v.onHand,
    reserved: v.reserved,
    sortOrder: v.sortOrder,
    values: v.values.map((vv) => {
      const attrGrouped = groupTranslationsByParent(
        vv.attributeValue.attribute.translations.map((t) => ({
          ...t,
          attributeId: vv.attributeValue.attribute.id,
        })),
        "attributeId",
        locale,
      ).get(vv.attributeValue.attribute.id);
      const valGrouped = groupTranslationsByParent(
        vv.attributeValue.translations.map((t) => ({
          ...t,
          attributeValueId: vv.attributeValue.id,
        })),
        "attributeValueId",
        locale,
      ).get(vv.attributeValue.id);
      const attrFa = requireFaRow(attrGrouped, "attribute");
      const valFa = requireFaRow(valGrouped, "attribute_value");
      return {
        attributeValue: {
          id: vv.attributeValue.id,
          slug: vv.attributeValue.slug,
          value: mergedTextField(locale, valFa.value, valGrouped?.active?.value) ?? valFa.value,
          attribute: {
            id: vv.attributeValue.attribute.id,
            slug: vv.attributeValue.attribute.slug,
            name: mergedTextField(locale, attrFa.name, attrGrouped?.active?.name) ?? attrFa.name,
          },
        },
      };
    }),
  }));

  return {
    id: raw.id,
    slug: text.storefrontSlug,
    sharedSlug: raw.slug,
    name: text.name,
    shortDescription: text.shortDescription,
    description: text.description,
    seoTitle: text.seoTitle,
    seoDescription: text.seoDescription,
    allowBackorder: raw.allowBackorder,
    lowStockThreshold: raw.lowStockThreshold,
    weightGrams: raw.weightGrams,
    publishedAt: raw.publishedAt,
    brand,
    primaryCategory,
    images,
    variants,
  };
}

export type StoreProduct = ReturnType<typeof mapStoreProduct>;