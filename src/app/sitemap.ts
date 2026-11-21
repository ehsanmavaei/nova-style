import type { MetadataRoute } from "next";
import { ProductStatus } from "@prisma/client";
import { LOCALES } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { appBaseUrl } from "@/lib/seo/app-url";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

function urlsForPath(
  path: string,
  extra?: Omit<MetadataRoute.Sitemap[number], "url">,
): MetadataRoute.Sitemap {
  const base = appBaseUrl();
  return LOCALES.map((locale) => ({
    url: `${base}${localizeStorefrontPath(path, locale)}`,
    ...extra,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, pages, brands] = await Promise.all([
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
    prisma.brand.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true },
    }),
  ]);

  const staticEntries = [
    ...urlsForPath("/", { changeFrequency: "daily", priority: 1 }),
    ...urlsForPath("/search", { changeFrequency: "weekly", priority: 0.5 }),
  ];

  return [
    ...staticEntries,
    ...categories.flatMap((c) =>
      urlsForPath(`/c/${c.slug}`, { changeFrequency: "weekly", priority: 0.7 }),
    ),
    ...brands.flatMap((b) =>
      urlsForPath(`/brand/${b.slug}`, { changeFrequency: "weekly", priority: 0.6 }),
    ),
    ...products.flatMap((p) =>
      urlsForPath(`/p/${p.slug}`, {
        lastModified: p.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      }),
    ),
    ...pages.flatMap((p) =>
      urlsForPath(`/page/${p.slug}`, { changeFrequency: "monthly", priority: 0.4 }),
    ),
  ];
}