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
      select: {
        slug: true,
        updatedAt: true,
        translations: { select: { locale: true, slug: true } },
      },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
    prisma.page.findMany({
      where: { isPublished: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
    prisma.brand.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
  ]);

  function slugForLocale(
    baseSlug: string,
    translations: { locale: string; slug: string | null }[],
    locale: (typeof LOCALES)[number],
  ): string {
    const row = translations.find((t) => t.locale === locale);
    return row?.slug?.trim() || baseSlug;
  }

  const staticEntries = [
    ...urlsForPath("/", { changeFrequency: "daily", priority: 1 }),
    ...urlsForPath("/search", { changeFrequency: "weekly", priority: 0.5 }),
  ];

  return [
    ...staticEntries,
    ...categories.flatMap((c) =>
      LOCALES.map((locale) =>
        urlsForPath(`/c/${slugForLocale(c.slug, c.translations, locale)}`, {
          changeFrequency: "weekly",
          priority: 0.7,
        }).find((e) => e.url.includes(`/${locale}/`)),
      ).filter((e): e is MetadataRoute.Sitemap[number] => Boolean(e)),
    ),
    ...brands.flatMap((b) =>
      LOCALES.map((locale) =>
        urlsForPath(`/brand/${slugForLocale(b.slug, b.translations, locale)}`, {
          changeFrequency: "weekly",
          priority: 0.6,
        }).find((e) => e.url.includes(`/${locale}/`)),
      ).filter((e): e is MetadataRoute.Sitemap[number] => Boolean(e)),
    ),
    ...products.flatMap((p) =>
      LOCALES.map((locale) =>
        urlsForPath(`/p/${slugForLocale(p.slug, p.translations, locale)}`, {
          lastModified: p.updatedAt,
          changeFrequency: "weekly",
          priority: 0.8,
        }).find((e) => e.url.includes(`/${locale}/`)),
      ).filter((e): e is MetadataRoute.Sitemap[number] => Boolean(e)),
    ),
    ...pages.flatMap((p) =>
      LOCALES.map((locale) =>
        urlsForPath(`/page/${slugForLocale(p.slug, p.translations, locale)}`, {
          changeFrequency: "monthly",
          priority: 0.4,
        }).find((e) => e.url.includes(`/${locale}/`)),
      ).filter((e): e is MetadataRoute.Sitemap[number] => Boolean(e)),
    ),
  ];
}