import type { MetadataRoute } from "next";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const [products, categories, pages] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null, status: ProductStatus.PUBLISHED },
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true },
    }),
    prisma.page.findMany({
      where: { isPublished: true },
      select: { slug: true },
    }),
  ]);

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "weekly", priority: 0.5 },
  ];

  return [
    ...staticEntries,
    ...categories.map((c) => ({
      url: `${base}/c/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${base}/p/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...pages.map((p) => ({
      url: `${base}/page/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];
}
