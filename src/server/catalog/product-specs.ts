import { prisma } from "@/server/db/prisma";
import { upsertProductSpecFaTranslation } from "@/server/content/sync-fa";
import { syncProductSpecEnTranslation } from "@/server/content/sync-en";

export type ProductSpecWrite = {
  name: string;
  value: string;
  sortOrder?: number;
  en?: { name?: string | null; value?: string | null } | null;
};

export async function listProductSpecs(productId: string) {
  return prisma.productSpec.findMany({
    where: { productId },
    orderBy: { sortOrder: "asc" },
    include: { translations: true },
  });
}

export async function createProductSpec(productId: string, input: ProductSpecWrite) {
  const max = await prisma.productSpec.aggregate({
    where: { productId },
    _max: { sortOrder: true },
  });
  return prisma.$transaction(async (tx) => {
    const row = await tx.productSpec.create({
      data: {
        productId,
        name: input.name.trim(),
        value: input.value.trim(),
        sortOrder: input.sortOrder ?? (max._max.sortOrder ?? -1) + 1,
      },
    });
    await upsertProductSpecFaTranslation(tx, row);
    if (input.en !== undefined) {
      await syncProductSpecEnTranslation(tx, row.id, input.en);
    }
    return row;
  });
}

export async function updateProductSpec(
  productId: string,
  specId: string,
  input: ProductSpecWrite,
): Promise<boolean> {
  const existing = await prisma.productSpec.findFirst({ where: { id: specId, productId } });
  if (!existing) return false;
  await prisma.$transaction(async (tx) => {
    const updated = await tx.productSpec.update({
      where: { id: specId },
      data: {
        name: input.name.trim(),
        value: input.value.trim(),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });
    await upsertProductSpecFaTranslation(tx, updated);
    if (input.en !== undefined) {
      await syncProductSpecEnTranslation(tx, specId, input.en);
    }
  });
  return true;
}

export async function deleteProductSpec(productId: string, specId: string): Promise<boolean> {
  const existing = await prisma.productSpec.findFirst({ where: { id: specId, productId } });
  if (!existing) return false;
  await prisma.productSpec.delete({ where: { id: specId } });
  return true;
}