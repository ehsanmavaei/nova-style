import type { ShopLocale } from "@/i18n/config";
import { clampLocaleForMode } from "@/lib/i18n/clamp-locale";
import { groupTranslationsByParent, mergedSlug, mergedTextField } from "@/server/content/entity-merge";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale, getLocaleModeSnapshot } from "@/server/settings/locale-mode";

export async function loadCmsPageById(pageId: string, locale: ShopLocale) {
  const [{ mode, defaultLocale }, contentPrimary] = await Promise.all([
    getLocaleModeSnapshot(),
    getContentPrimaryLocale(),
  ]);
  const effectiveLocale = clampLocaleForMode(locale, mode, defaultLocale);
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    include: { translations: prismaTranslationWhere(effectiveLocale, contentPrimary) },
  });
  if (!page || !page.isPublished) return null;

  const bucket = groupTranslationsByParent(
    page.translations.map((t) => ({ ...t, pageId: page.id })),
    "pageId",
    effectiveLocale,
    contentPrimary,
  ).get(page.id);

  return {
    id: page.id,
    slug: mergedSlug(page.slug, effectiveLocale, bucket?.active?.slug ?? null),
    sharedSlug: page.slug,
    title:
      mergedTextField(
        effectiveLocale,
        contentPrimary,
        bucket?.primary?.title,
        bucket?.active?.title,
        bucket?.alternate?.title,
        page.title,
      ) ?? page.title,
    body:
      mergedTextField(
        effectiveLocale,
        contentPrimary,
        bucket?.primary?.body,
        bucket?.active?.body,
        bucket?.alternate?.body,
        page.body,
      ) ?? page.body,
    seoTitle: mergedTextField(
      effectiveLocale,
      contentPrimary,
      bucket?.primary?.seoTitle,
      bucket?.active?.seoTitle,
      bucket?.alternate?.seoTitle,
      page.seoTitle,
    ),
    seoDescription: mergedTextField(
      effectiveLocale,
      contentPrimary,
      bucket?.primary?.seoDescription,
      bucket?.active?.seoDescription,
      bucket?.alternate?.seoDescription,
      page.seoDescription,
    ),
  };
}