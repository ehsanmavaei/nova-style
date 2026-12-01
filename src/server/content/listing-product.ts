import type { ShopLocale } from "@/i18n/config";
import type { Prisma } from "@prisma/client";
import { groupTranslationsByParent, mergedName, mergedSlug, mergedTextField } from "./entity-merge";
import { groupProductTranslations, localizeProductText } from "./product";
import { prismaTranslationWhere } from "./translation-locales";

export const listingProductInclude = (locale: ShopLocale, contentPrimary: ShopLocale = "fa") =>
  ({
    translations: prismaTranslationWhere(locale, contentPrimary),
    brand: {
      select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
    },
    images: {
      orderBy: { sortOrder: "asc" as const },
      take: 1,
      include: { translations: prismaTranslationWhere(locale, contentPrimary) },
    },
    variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" as const } },
  }) satisfies Prisma.ProductInclude;

export type RawListingProduct = Prisma.ProductGetPayload<{ include: ReturnType<typeof listingProductInclude> }>;

function mapBrand(
  brand: NonNullable<RawListingProduct["brand"]>,
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
): { name: string; slug: string } {
  const grouped = groupTranslationsByParent(
    brand.translations.map((t) => ({ ...t, brandId: brand.id })),
    "brandId",
    locale,
    contentPrimary,
  ).get(brand.id);
  const name = mergedName(locale, grouped, "brand", brand.name, contentPrimary);
  const slug = mergedSlug(brand.slug, locale, grouped?.active?.slug ?? null);
  return { name, slug };
}

export function mapListingProduct(
  raw: RawListingProduct,
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
) {
  const trans = groupProductTranslations(
    raw.translations.map((t) => ({ ...t, productId: raw.id })),
    locale,
    contentPrimary,
  );
  const text = localizeProductText(raw.slug, locale, trans.get(raw.id), raw, contentPrimary);

  const img = raw.images[0];
  let imageAlt = text.name;
  if (img) {
    const grouped = groupTranslationsByParent(
      img.translations.map((t) => ({ ...t, imageId: img.id })),
      "imageId",
      locale,
      contentPrimary,
    ).get(img.id);
    imageAlt =
      mergedTextField(
        locale,
        contentPrimary,
        grouped?.primary?.alt,
        grouped?.active?.alt,
        grouped?.alternate?.alt,
        img.alt,
      ) || text.name;
  }

  return {
    id: raw.id,
    slug: text.storefrontSlug,
    name: text.name,
    publishedAt: raw.publishedAt,
    shortDescription: text.shortDescription,
    brand: raw.brand ? mapBrand(raw.brand, locale, contentPrimary) : null,
    images: img ? [{ keyThumb: img.keyThumb, keyMd: img.keyMd, alt: imageAlt }] : [],
    variants: raw.variants,
  };
}

export function mapListingProducts(
  rows: RawListingProduct[],
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
) {
  return rows.map((r) => mapListingProduct(r, locale, contentPrimary));
}