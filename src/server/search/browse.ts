import { ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type BrowseSort = "new" | "sale";

export async function browsePublishedProducts(options: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  sort?: BrowseSort;
}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = options.pageSize ?? 24;
  const sort = options.sort === "sale" ? "sale" : "new";

  let categoryId: string | undefined;
  if (options.categorySlug?.trim()) {
    const category = await prisma.category.findFirst({
      where: {
        slug: options.categorySlug.trim(),
        deletedAt: null,
        isActive: true,
      },
      select: { id: true },
    });
    if (!category) {
      return { items: [], total: 0, page, pageSize };
    }
    categoryId = category.id;
  }

  const now = new Date();
  const where = {
    deletedAt: null,
    status: ProductStatus.PUBLISHED,
    ...(categoryId ? { categories: { some: { categoryId } } } : {}),
    ...(sort === "sale"
      ? {
          variants: {
            some: {
              deletedAt: null,
              isActive: true,
              salePrice: { not: null },
              OR: [
                { saleStartsAt: null, saleEndsAt: null },
                { saleStartsAt: { lte: now }, saleEndsAt: { gte: now } },
                { saleStartsAt: { lte: now }, saleEndsAt: null },
                { saleStartsAt: null, saleEndsAt: { gte: now } },
              ],
            },
          },
        }
      : {}),
  };

  const total = await prisma.product.count({ where });
  const items = await prisma.product.findMany({
    where,
    orderBy: sort === "sale" ? { updatedAt: "desc" } : { publishedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      brand: { select: { name: true, slug: true } },
      variants: {
        where: { deletedAt: null, isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  return { items, total, page, pageSize };
}