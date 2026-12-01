import type { ShopLocale } from "@/i18n/config";
import type { Prisma } from "@prisma/client";
import { groupTranslationsByParent, mergedName, mergedSlug, mergedTextField, requirePrimaryRow } from "./entity-merge";
import { localizeProductText, groupProductTranslations } from "./product";
import { prismaTranslationWhere } from "./translation-locales";

export const storeProductInclude = (locale: ShopLocale, contentPrimary: ShopLocale = "fa") =>
  ({
    translations: prismaTranslationWhere(locale, contentPrimary),
    brand: {
      select: {
        id: true,
        slug: true,
        name: true,
        translations: prismaTranslationWhere(locale, contentPrimary),
      },
    },
    primaryCategory: {
      select: {
        id: true,
        slug: true,
        name: true,
        translations: prismaTranslationWhere(locale, contentPrimary),
      },
    },
    images: {
      orderBy: { sortOrder: "asc" as const },
      include: { translations: prismaTranslationWhere(locale, contentPrimary) },
    },
    variants: {
      where: { deletedAt: null, isActive: true },
      orderBy: { sortOrder: "asc" as const },
      include: {
        values: {
          include: {
            attributeValue: {
              include: {
                attribute: { include: { translations: prismaTranslationWhere(locale, contentPrimary) } },
                translations: prismaTranslationWhere(locale, contentPrimary),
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
  contentPrimary: ShopLocale = "fa",
) {
  const grouped = groupTranslationsByParent(
    translations.map((t) => ({ ...t, entityId: id })),
    "entityId",
    locale,
    contentPrimary,
  ).get(id);
  const name = mergedName(locale, grouped, entityLabel, legacyName, contentPrimary);
  const storefrontSlug = mergedSlug(baseSlug, locale, grouped?.active?.slug ?? null);
  return { id, name, slug: storefrontSlug, sharedSlug: baseSlug };
}

function mapImageAlt(
  locale: ShopLocale,
  image: RawStoreProduct["images"][number],
  productName: string,
  contentPrimary: ShopLocale = "fa",
): string {
  const grouped = groupTranslationsByParent(
    image.translations.map((t) => ({ ...t, imageId: image.id })),
    "imageId",
    locale,
    contentPrimary,
  ).get(image.id);
  const alt = mergedTextField(
    locale,
    contentPrimary,
    grouped?.primary?.alt,
    grouped?.active?.alt,
    grouped?.alternate?.alt,
    image.alt,
  );
  return alt || productName;
}

export function mapStoreProduct(raw: RawStoreProduct, locale: ShopLocale, contentPrimary: ShopLocale = "fa") {
  const productTrans = groupProductTranslations(
    raw.translations.map((t) => ({ ...t, productId: raw.id })),
    locale,
    contentPrimary,
  );
  const text = localizeProductText(raw.slug, locale, productTrans.get(raw.id), raw, contentPrimary);

  const brand = raw.brand
    ? mapNamedEntity(
        raw.brand.slug,
        locale,
        raw.brand.translations,
        raw.brand.id,
        "brand",
        raw.brand.name,
        contentPrimary,
      )
    : null;

  const primaryCategory = raw.primaryCategory
    ? mapNamedEntity(
        raw.primaryCategory.slug,
        locale,
        raw.primaryCategory.translations,
        raw.primaryCategory.id,
        "category",
        raw.primaryCategory.name,
        contentPrimary,
      )
    : null;

  const images = raw.images.map((img) => ({
    id: img.id,
    keyThumb: img.keyThumb,
    keyMd: img.keyMd,
    keyLg: img.keyLg,
    sortOrder: img.sortOrder,
    alt: mapImageAlt(locale, img, text.name, contentPrimary),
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
        contentPrimary,
      ).get(vv.attributeValue.attribute.id);
      const valGrouped = groupTranslationsByParent(
        vv.attributeValue.translations.map((t) => ({
          ...t,
          attributeValueId: vv.attributeValue.id,
        })),
        "attributeValueId",
        locale,
        contentPrimary,
      ).get(vv.attributeValue.id);
      const attrPrimary = requirePrimaryRow(attrGrouped, "attribute", contentPrimary);
      const valPrimary = requirePrimaryRow(valGrouped, "attribute_value", contentPrimary);
      return {
        attributeValue: {
          id: vv.attributeValue.id,
          slug: vv.attributeValue.slug,
          value:
            mergedTextField(
              locale,
              contentPrimary,
              valPrimary.value,
              valGrouped?.active?.value,
              valGrouped?.alternate?.value,
              vv.attributeValue.value,
            ) ?? valPrimary.value,
          attribute: {
            id: vv.attributeValue.attribute.id,
            slug: vv.attributeValue.attribute.slug,
            name:
              mergedTextField(
                locale,
                contentPrimary,
                attrPrimary.name,
                attrGrouped?.active?.name,
                attrGrouped?.alternate?.name,
                vv.attributeValue.attribute.name,
              ) ?? attrPrimary.name,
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