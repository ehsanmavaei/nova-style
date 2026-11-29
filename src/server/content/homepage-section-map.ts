import type { Prisma } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, requireFaRow } from "./entity-merge";

type SectionTranslation = {
  sectionId: string;
  locale: ShopLocale;
  config: Prisma.JsonValue;
};

export function resolveHomepageSectionConfig(
  section: { id: string; config: Prisma.JsonValue; translations: SectionTranslation[] },
  locale: ShopLocale,
): Prisma.JsonValue {
  const bucket = groupTranslationsByParent(
    section.translations.map((t) => ({ ...t, sectionId: section.id })),
    "sectionId",
    locale,
  ).get(section.id);
  const fa = requireFaRow(bucket, "homepage_section");
  const active = locale === "fa" ? fa : bucket?.active;
  return active?.config ?? fa.config ?? section.config;
}