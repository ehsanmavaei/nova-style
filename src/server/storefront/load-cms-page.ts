import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedSlug, mergedTextField, requireFaRow } from "@/server/content/entity-merge";
import { prisma } from "@/server/db/prisma";

const trLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

export async function loadCmsPageById(pageId: string, locale: ShopLocale) {
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    include: { translations: trLocales(locale) },
  });
  if (!page || !page.isPublished) return null;

  const bucket = groupTranslationsByParent(
    page.translations.map((t) => ({ ...t, pageId: page.id })),
    "pageId",
    locale,
  ).get(page.id);
  const fa = requireFaRow(bucket, "page");
  const active = locale === "fa" ? fa : bucket?.active;

  return {
    id: page.id,
    slug: mergedSlug(page.slug, locale, active?.slug ?? null),
    sharedSlug: page.slug,
    title: mergedTextField(locale, fa.title, active?.title) ?? page.title,
    body: mergedTextField(locale, fa.body, active?.body) ?? page.body,
    seoTitle: mergedTextField(locale, fa.seoTitle, active?.seoTitle),
    seoDescription: mergedTextField(locale, fa.seoDescription, active?.seoDescription),
  };
}