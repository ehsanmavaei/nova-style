import { categoryImageVariantKeys } from "@/lib/catalog/category-image-url";
import { deleteObject } from "@/lib/storage";
import { prisma } from "@/server/db/prisma";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";

export async function replaceCategoryImage(categoryId: string, buffer: Buffer) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, deletedAt: null },
    select: { imageKey: true },
  });
  if (!existing) {
    throw new Error("not_found");
  }

  const processed = await processAndStoreProductImage(buffer, "categories");

  if (existing.imageKey) {
    await deleteCategoryStoredKeys(existing.imageKey);
  }

  await prisma.category.update({
    where: { id: categoryId },
    data: { imageKey: processed.keyThumb },
  });

  return processed;
}

export async function removeCategoryImage(categoryId: string) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, deletedAt: null },
    select: { imageKey: true },
  });
  if (!existing) {
    throw new Error("not_found");
  }
  if (existing.imageKey) {
    await deleteCategoryStoredKeys(existing.imageKey);
  }
  await prisma.category.update({
    where: { id: categoryId },
    data: { imageKey: null },
  });
}

async function deleteCategoryStoredKeys(imageKey: string) {
  const keys = new Set(categoryImageVariantKeys(imageKey));
  keys.add(imageKey);
  await Promise.all([...keys].map((k) => deleteObject(k).catch(() => undefined)));
}