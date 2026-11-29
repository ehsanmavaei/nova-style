import type { ShopLocale } from "@/i18n/config";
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
  base: { id: string; slug: string },
  translations: CategoryTranslationRow[],
  locale: ShopLocale,
) {
  const grouped = groupTranslationsByParent(translations, "categoryId", locale).get(base.id);
  const fa = grouped?.fa;
  if (!fa) {
    throw new Error("missing_fa_category_translation");
  }
  const active = locale === "fa" ? fa : grouped?.active;
  return {
    id: base.id,
    slug: mergedSlug(base.slug, locale, active?.slug ?? null),
    sharedSlug: base.slug,
    name: mergedName(locale, grouped, "category"),
    description: mergedTextField(locale, fa.description, active?.description),
    seoTitle: mergedTextField(locale, fa.seoTitle, active?.seoTitle),
    seoDescription: mergedTextField(locale, fa.seoDescription, active?.seoDescription),
  };
}