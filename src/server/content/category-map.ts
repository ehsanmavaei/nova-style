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
  contentPrimary: ShopLocale = "fa",
) {
  const grouped = groupTranslationsByParent(translations, "categoryId", locale, contentPrimary).get(base.id);
  const legacy: CategoryLegacyColumns | undefined = base.name
    ? {
        name: base.name,
        description: base.description ?? null,
        seoTitle: base.seoTitle ?? null,
        seoDescription: base.seoDescription ?? null,
      }
    : undefined;
  return {
    id: base.id,
    slug: mergedSlug(base.slug, locale, grouped?.active?.slug ?? null),
    sharedSlug: base.slug,
    name: mergedName(locale, grouped, "category", legacy?.name, contentPrimary),
    description: mergedTextField(
      locale,
      contentPrimary,
      grouped?.primary?.description,
      grouped?.active?.description,
      grouped?.alternate?.description,
      legacy?.description,
    ),
    seoTitle: mergedTextField(
      locale,
      contentPrimary,
      grouped?.primary?.seoTitle,
      grouped?.active?.seoTitle,
      grouped?.alternate?.seoTitle,
      legacy?.seoTitle,
    ),
    seoDescription: mergedTextField(
      locale,
      contentPrimary,
      grouped?.primary?.seoDescription,
      grouped?.active?.seoDescription,
      grouped?.alternate?.seoDescription,
      legacy?.seoDescription,
    ),
  };
}