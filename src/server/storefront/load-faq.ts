import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { groupTranslationsByParent, mergedTextField } from "@/server/content/entity-merge";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export type StorefrontFaqItem = { id: string; question: string; answer: string };

export async function loadPublishedFaqs(locale?: ShopLocale): Promise<StorefrontFaqItem[]> {
  const loc = locale ?? getActiveLocale();
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.faq.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
    include: { translations: prismaTranslationWhere(loc, contentPrimary) },
  });
  return rows.map((f) => {
    const bucket = groupTranslationsByParent(
      f.translations.map((t) => ({ ...t, faqId: f.id })),
      "faqId",
      loc,
      contentPrimary,
    ).get(f.id);
    return {
      id: f.id,
      question:
        mergedTextField(
          loc,
          contentPrimary,
          bucket?.primary?.question,
          bucket?.active?.question,
          bucket?.alternate?.question,
          f.question,
        ) ?? f.question,
      answer:
        mergedTextField(
          loc,
          contentPrimary,
          bucket?.primary?.answer,
          bucket?.active?.answer,
          bucket?.alternate?.answer,
          f.answer,
        ) ?? f.answer,
    };
  });
}