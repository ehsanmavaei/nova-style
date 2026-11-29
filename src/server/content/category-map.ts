import type { ShopLocale } from "@/i18n/config";
import { type CategoryLegacyColumns } from "./fa-legacy-fallback";
import { groupTranslationsByParent, mergedName, mergedSlug, mergedTextField } from "./entity-merge";

type CategoryTranslationRow = {
  categoryId: string;
  locale: ShopLocale;
  name: string;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  slug?: string | null;
};

export function mapCategoryForStorefront(
  base: { id: string; slug: string } & Partial<CategoryLegacyColumns>,
  translations: CategoryTranslationRow[],
  locale: ShopLocale,
) {
  const grouped = groupTranslationsByParent(translations, "categoryId", locale).get(base.id);
  const fa = grouped?.fa;
  const legacy: CategoryLegacyColumns | undefined = base.name
    ? {
        name: base.name,
        description: base.description ?? null,
        seoTitle: base.seoTitle ?? null,
        seoDescription: base.seoDescription ?? null,
      }
    : undefined;
  const faDescription = fa?.description ?? legacy?.description ?? null;
  const faSeoTitle = fa?.seoTitle ?? legacy?.seoTitle ?? null;
  const faSeoDescription = fa?.seoDescription ?? legacy?.seoDescription ?? null;
  return {
    id: base.id,
    slug: mergedSlug(base.slug, locale, grouped?.active?.slug ?? null),
    sharedSlug: base.slug,
    name: mergedName(locale, grouped, "category", legacy?.name),
    description: mergedTextField(locale, faDescription, grouped?.active?.description),
    seoTitle: mergedTextField(locale, faSeoTitle, grouped?.active?.seoTitle),
    seoDescription: mergedTextField(locale, faSeoDescription, grouped?.active?.seoDescription),
  };
}