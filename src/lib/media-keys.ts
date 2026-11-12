import { prisma } from "@/server/db/prisma";

export async function collectReferencedMediaKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  const add = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    if (trimmed) keys.add(trimmed);
  };

  const [images, banners, categories, brands, settings, reviewImages] = await Promise.all([
    prisma.productImage.findMany({ select: { keyThumb: true, keyMd: true, keyLg: true } }),
    prisma.banner.findMany({ select: { imageKey: true, mobileImageKey: true } }),
    prisma.category.findMany({ select: { imageKey: true } }),
    prisma.brand.findMany({ select: { logoKey: true } }),
    prisma.storeSettings.findUnique({ where: { id: 1 }, select: { logoKey: true } }),
    prisma.reviewImage.findMany({ select: { imageKey: true } }),
  ]);

  for (const row of images) {
    add(row.keyThumb);
    add(row.keyMd);
    add(row.keyLg);
  }
  for (const row of banners) {
    add(row.imageKey);
    add(row.mobileImageKey);
  }
  for (const row of categories) add(row.imageKey);
  for (const row of brands) add(row.logoKey);
  add(settings?.logoKey);
  for (const row of reviewImages) add(row.imageKey);

  return keys;
}
