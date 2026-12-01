import type { Prisma } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent } from "./entity-merge";

type SectionTranslation = {
  sectionId: string;
  locale: ShopLocale;
  config: Prisma.JsonValue;
};

export function resolveHomepageSectionConfig(
  section: { id: string; config: Prisma.JsonValue; translations: SectionTranslation[] },
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
): Prisma.JsonValue {
  const bucket = groupTranslationsByParent(
    section.translations.map((t) => ({ ...t, sectionId: section.id })),
    "sectionId",
    locale,
    contentPrimary,
  ).get(section.id);
  const active = locale === contentPrimary ? bucket?.primary : bucket?.active;
  return active?.config ?? bucket?.primary?.config ?? bucket?.alternate?.config ?? section.config;
}