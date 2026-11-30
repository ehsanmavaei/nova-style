import { prisma } from "@/server/db/prisma";
import { deleteObject } from "@/lib/storage";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";
import { mediaUrlFromKey } from "@/server/storage/config";
import { PRODUCT_MAX_IMAGES } from "@/lib/catalog/product-images";
import type { AdminProductImageJson } from "@/lib/catalog/admin-product-image";
import { upsertProductImageFaTranslation } from "@/server/content/sync-fa";
import { syncProductImageEnTranslation } from "@/server/content/sync-en";

export function versionFromImageKey(keyThumb: string): string {
  const parts = keyThumb.split("/");
  return parts.length >= 2 ? (parts[1] ?? keyThumb) : keyThumb;
}

export async function listAdminProductImages(productId: string): Promise<AdminProductImageJson[]> {
  const rows = await prisma.productImage.findMany({
    where: { productId },
    orderBy: { sortOrder: "asc" },
  });
  return rows.map((row, index) => {
    const version = versionFromImageKey(row.keyThumb);
    const query = `v=${encodeURIComponent(version)}`;
    const withVersion = (key: string) => `${mediaUrlFromKey(key)}?${query}`;
    return {
      id: row.id,
      alt: row.alt,
      sortOrder: row.sortOrder,
      isMain: index === 0,
      keyThumb: row.keyThumb,
      keyMd: row.keyMd,
      keyLg: row.keyLg,
      urls: {
        thumb: withVersion(row.keyThumb),
        md: withVersion(row.keyMd),
        lg: withVersion(row.keyLg),
      },
      version,
    };
  });
}

type ImageKeys = { keyThumb: string; keyMd: string; keyLg: string };

async function deleteImageObjects(keys: ImageKeys): Promise<void> {
  await Promise.all([
    deleteObject(keys.keyThumb).catch(() => undefined),
    deleteObject(keys.keyMd).catch(() => undefined),
    deleteObject(keys.keyLg).catch(() => undefined),
    deleteObject(keys.keyLg.replace(/lg\.webp$/, "xl.webp")).catch(() => undefined),
  ]);
}

export async function countProductImages(productId: string): Promise<number> {
  return prisma.productImage.count({ where: { productId } });
}

export async function assertProductImageCapacity(productId: string): Promise<void> {
  const count = await countProductImages(productId);
  if (count >= PRODUCT_MAX_IMAGES) {
    throw new Error("image_limit");
  }
}

export async function deleteProductImage(productId: string, imageId: string): Promise<boolean> {
  const row = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!row) {
    return false;
  }
  await deleteImageObjects(row);
  await prisma.productImage.delete({ where: { id: imageId } });
  return true;
}

export async function replaceProductImage(
  productId: string,
  imageId: string,
  buffer: Buffer,
  alt: string,
): Promise<boolean> {
  const row = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!row) {
    return false;
  }
  const processed = await processAndStoreProductImage(buffer);
  const oldKeys = { keyThumb: row.keyThumb, keyMd: row.keyMd, keyLg: row.keyLg };
  const altText = alt || row.alt;
  await prisma.$transaction(async (tx) => {
    const updated = await tx.productImage.update({
      where: { id: imageId },
      data: {
        alt: altText,
        width: processed.width,
        height: processed.height,
        keyThumb: processed.keyThumb,
        keyMd: processed.keyMd,
        keyLg: processed.keyLg,
      },
    });
    await upsertProductImageFaTranslation(tx, updated);
  });
  await deleteImageObjects(oldKeys);
  return true;
}

export async function updateProductImageAlt(
  productId: string,
  imageId: string,
  alt: string,
  en?: { alt?: string | null } | null,
): Promise<boolean> {
  const row = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!row) {
    return false;
  }
  await prisma.$transaction(async (tx) => {
    const updated = await tx.productImage.update({
      where: { id: imageId },
      data: { alt: alt.trim() },
    });
    await upsertProductImageFaTranslation(tx, updated);
    if (en !== undefined) {
      await syncProductImageEnTranslation(tx, imageId, en?.alt);
    }
  });
  return true;
}

export async function reorderProductImages(productId: string, orderedIds: string[]): Promise<void> {
  const existing = await prisma.productImage.findMany({
    where: { productId },
    select: { id: true },
  });
  const set = new Set(existing.map((e) => e.id));
  if (orderedIds.length !== existing.length || orderedIds.some((id) => !set.has(id))) {
    throw new Error("invalid_order");
  }
  await prisma.$transaction(
    orderedIds.map((id, sortOrder) =>
      prisma.productImage.update({ where: { id }, data: { sortOrder } }),
    ),
  );
}

export async function setMainProductImage(productId: string, imageId: string): Promise<void> {
  const images = await prisma.productImage.findMany({
    where: { productId },
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });
  const idx = images.findIndex((i) => i.id === imageId);
  if (idx < 0) {
    throw new Error("not_found");
  }
  const ordered = [imageId, ...images.filter((i) => i.id !== imageId).map((i) => i.id)];
  await reorderProductImages(productId, ordered);
}