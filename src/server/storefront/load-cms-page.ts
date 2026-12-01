import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedSlug, mergedTextField } from "@/server/content/entity-merge";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export async function loadCmsPageById(pageId: string, locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    include: { translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  if (!page || !page.isPublished) return null;

  const bucket = groupTranslationsByParent(
    page.translations.map((t) => ({ ...t, pageId: page.id })),
    "pageId",
    locale,
    contentPrimary,
  ).get(page.id);

  return {
    id: page.id,
    slug: mergedSlug(page.slug, locale, bucket?.active?.slug ?? null),
    sharedSlug: page.slug,
    title:
      mergedTextField(
        locale,
        contentPrimary,
        bucket?.primary?.title,
        bucket?.active?.title,
        bucket?.alternate?.title,
        page.title,
      ) ?? page.title,
    body:
      mergedTextField(
        locale,
        contentPrimary,
        bucket?.primary?.body,
        bucket?.active?.body,
        bucket?.alternate?.body,
        page.body,
      ) ?? page.body,
    seoTitle: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.seoTitle,
      bucket?.active?.seoTitle,
      bucket?.alternate?.seoTitle,
      page.seoTitle,
    ),
    seoDescription: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.seoDescription,
      bucket?.active?.seoDescription,
      bucket?.alternate?.seoDescription,
      page.seoDescription,
    ),
  };
}