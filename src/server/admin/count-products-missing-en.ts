import { prisma } from "@/server/db/prisma";

export async function countProductsMissingEn(): Promise<number> {
  return prisma.product.count({
    where: { deletedAt: null, translations: { none: { locale: "en" } } },
  });
}