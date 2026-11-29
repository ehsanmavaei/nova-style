import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "@/server/content/entity-merge";
import { prisma } from "@/server/db/prisma";

const trLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

export type StorefrontFaqItem = { id: string; question: string; answer: string };

export async function loadPublishedFaqs(locale?: ShopLocale): Promise<StorefrontFaqItem[]> {
  const loc = locale ?? getActiveLocale();
  const rows = await prisma.faq.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
    include: { translations: trLocales(loc) },
  });
  return rows.map((f) => {
    const bucket = groupTranslationsByParent(
      f.translations.map((t) => ({ ...t, faqId: f.id })),
      "faqId",
      loc,
    ).get(f.id);
    const fa = requireFaRow(bucket, "faq");
    const active = loc === "fa" ? fa : bucket?.active;
    return {
      id: f.id,
      question: mergedTextField(loc, fa.question, active?.question) ?? f.question,
      answer: mergedTextField(loc, fa.answer, active?.answer) ?? f.answer,
    };
  });
}