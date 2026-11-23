import { HomepageSectionType } from "@prisma/client";
import { t } from "@/lib/i18n";

const SECTION_TYPES = Object.values(HomepageSectionType);

export function homepageSectionTypeLabel(type: string): string {
  const key = `admin.homepageSections.${type}` as Parameters<typeof t>[0];
  const label = t(key);
  return label === key ? type : label;
}

export function homepageSectionTypesMissing(): string[] {
  return SECTION_TYPES.filter((type) => {
    const key = `admin.homepageSections.${type}` as Parameters<typeof t>[0];
    return t(key) === key;
  });
}