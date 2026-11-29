import type { ShopLocale } from "@/i18n/config";
import type { Prisma } from "@prisma/client";
import { groupTranslationsByParent, mergedName, mergedSlug, mergedTextField, requireFaRow } from "./entity-merge";
import { groupProductTranslations, localizeProductText } from "./product";

const translationLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

export const listingProductInclude = (locale: ShopLocale) =>
  ({
    translations: translationLocales(locale),
    brand: { select: { id: true, slug: true, translations: translationLocales(locale) } },
    images: { orderBy: { sortOrder: "asc" as const }, take: 1, include: { translations: translationLocales(locale) } },
    variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" as const } },
  }) satisfies Prisma.ProductInclude;

export type RawListingProduct = Prisma.ProductGetPayload<{ include: ReturnType<typeof listingProductInclude> }>;

function mapBrand(
  brand: NonNullable<RawListingProduct["brand"]>,
  locale: ShopLocale,
): { name: string; slug: string } {
  const grouped = groupTranslationsByParent(
    brand.translations.map((t) => ({ ...t, brandId: brand.id })),
    "brandId",
    locale,
  ).get(brand.id);
  const name = mergedName(locale, grouped, "brand");
  const slug = mergedSlug(brand.slug, locale, grouped?.active?.slug ?? null);
  return { name, slug };
}

export function mapListingProduct(raw: RawListingProduct, locale: ShopLocale) {
  const trans = groupProductTranslations(
    raw.translations.map((t) => ({ ...t, productId: raw.id })),
    locale,
  );
  const text = localizeProductText(raw.slug, locale, trans.get(raw.id));

  const img = raw.images[0];
  let imageAlt = text.name;
  if (img) {
    const grouped = groupTranslationsByParent(
      img.translations.map((t) => ({ ...t, imageId: img.id })),
      "imageId",
      locale,
    ).get(img.id);
    const fa = requireFaRow(grouped, "product_image");
    imageAlt = mergedTextField(locale, fa.alt, grouped?.active?.alt) || text.name;
  }

  return {
    id: raw.id,
    slug: text.storefrontSlug,
    name: text.name,
    publishedAt: raw.publishedAt,
    shortDescription: text.shortDescription,
    brand: raw.brand ? mapBrand(raw.brand, locale) : null,
    images: img ? [{ keyThumb: img.keyThumb, keyMd: img.keyMd, alt: imageAlt }] : [],
    variants: raw.variants,
  };
}

export function mapListingProducts(rows: RawListingProduct[], locale: ShopLocale) {
  return rows.map((r) => mapListingProduct(r, locale));
}