import { HomepageSectionType, type PrismaClient } from "@prisma/client";

export const DEFAULT_HOMEPAGE_SECTION_ORDER: HomepageSectionType[] = [
  HomepageSectionType.BANNER,
  HomepageSectionType.CATEGORIES,
  HomepageSectionType.NEW_ARRIVALS,
  HomepageSectionType.DISCOUNTED,
  HomepageSectionType.BESTSELLERS,
  HomepageSectionType.FEATURED,
  HomepageSectionType.TRUST,
  HomepageSectionType.BRANDS,
  HomepageSectionType.SOCIAL,
];

const DEFAULT_TYPE_SET = new Set<string>(DEFAULT_HOMEPAGE_SECTION_ORDER);

export function applyDefaultHomepageSectionOrder<
  T extends { type: string; sortOrder: number; isVisible: boolean },
>(items: T[]): T[] {
  const byType = new Map(items.map((item) => [item.type, item]));
  const ordered: T[] = [];

  for (let i = 0; i < DEFAULT_HOMEPAGE_SECTION_ORDER.length; i++) {
    const type = DEFAULT_HOMEPAGE_SECTION_ORDER[i]!;
    const item = byType.get(type);
    if (item) {
      ordered.push({ ...item, sortOrder: i, isVisible: true });
    }
  }

  const tail = items
    .filter((item) => !DEFAULT_TYPE_SET.has(item.type))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  let idx = ordered.length;
  for (const item of tail) {
    ordered.push({ ...item, sortOrder: idx++, isVisible: true });
  }

  return ordered;
}

/** Ensure each default section exists once; does not change order or visibility on re-run. */
export async function ensureHomepageSectionsExist(
  prisma: Pick<PrismaClient, "homepageSection">,
): Promise<void> {
  for (let i = 0; i < DEFAULT_HOMEPAGE_SECTION_ORDER.length; i++) {
    const type = DEFAULT_HOMEPAGE_SECTION_ORDER[i]!;
    const row = await prisma.homepageSection.findFirst({ where: { type } });
    if (!row) {
      await prisma.homepageSection.create({
        data: { type, sortOrder: i, isVisible: true, config: {} },
      });
    }
  }
}

/** Create or update every default section with canonical order and visibility. */
export async function upsertHomepageSectionsToDefault(
  prisma: Pick<PrismaClient, "homepageSection">,
): Promise<void> {
  for (let i = 0; i < DEFAULT_HOMEPAGE_SECTION_ORDER.length; i++) {
    const type = DEFAULT_HOMEPAGE_SECTION_ORDER[i]!;
    const row = await prisma.homepageSection.findFirst({ where: { type } });
    if (row) {
      await prisma.homepageSection.update({
        where: { id: row.id },
        data: { sortOrder: i, isVisible: true },
      });
    } else {
      await prisma.homepageSection.create({
        data: { type, sortOrder: i, isVisible: true, config: {} },
      });
    }
  }
}