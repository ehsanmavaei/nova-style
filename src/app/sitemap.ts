import type { MetadataRoute } from "next";
import { ProductStatus } from "@prisma/client";
import { LOCALES, type ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { buildEntityHrefLanguages } from "@/lib/seo/page-metadata";
import { appBaseUrl } from "@/lib/seo/app-url";
import { pathsPerLocale } from "@/server/seo/locale-slug-paths";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

type SlugTr = { locale: string; slug: string | null };

function langMapForEntity(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: SlugTr[],
): Record<string, string> {
  return buildEntityHrefLanguages(pathsPerLocale(kind, baseSlug, translations));
}

function entriesForLanguages(
  pathsByLocale: Record<ShopLocale, string>,
  languages: Record<string, string>,
  extra?: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">,
): MetadataRoute.Sitemap {
  const base = appBaseUrl();
  return LOCALES.map((locale) => ({
    url: `${base}${localizeStorefrontPath(pathsByLocale[locale], locale)}`,
    alternates: { languages },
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

  const base = appBaseUrl();
  const staticLanguages = (() => {
    const languages: Record<string, string> = {};
    for (const loc of LOCALES) {
      languages[loc] = `${base}${localizeStorefrontPath("/", loc)}`;
    }
    languages["x-default"] = languages.fa!;
    return languages;
  })();

  const staticExtra = [
    ...entriesForLanguages(
      { fa: "/", en: "/" },
      staticLanguages,
      { changeFrequency: "daily", priority: 1 },
    ),
    ...LOCALES.map((locale) => ({
      url: `${base}${localizeStorefrontPath("/search", locale)}`,
      alternates: {
        languages: {
          fa: `${base}${localizeStorefrontPath("/search", "fa")}`,
          en: `${base}${localizeStorefrontPath("/search", "en")}`,
          "x-default": `${base}${localizeStorefrontPath("/search", "fa")}`,
        },
      },
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...LOCALES.map((locale) => ({
      url: `${base}${localizeStorefrontPath("/faq", locale)}`,
      alternates: {
        languages: {
          fa: `${base}${localizeStorefrontPath("/faq", "fa")}`,
          en: `${base}${localizeStorefrontPath("/faq", "en")}`,
          "x-default": `${base}${localizeStorefrontPath("/faq", "fa")}`,
        },
      },
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  return [
    ...staticExtra,
    ...products.flatMap((p) => {
      const paths = pathsPerLocale("product", p.slug, p.translations);
      const languages = langMapForEntity("product", p.slug, p.translations);
      return entriesForLanguages(paths, languages, {
        lastModified: p.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }),
    ...categories.flatMap((c) => {
      const paths = pathsPerLocale("category", c.slug, c.translations);
      const languages = langMapForEntity("category", c.slug, c.translations);
      return entriesForLanguages(paths, languages, { changeFrequency: "weekly", priority: 0.7 });
    }),
    ...brands.flatMap((b) => {
      const paths = pathsPerLocale("brand", b.slug, b.translations);
      const languages = langMapForEntity("brand", b.slug, b.translations);
      return entriesForLanguages(paths, languages, { changeFrequency: "weekly", priority: 0.6 });
    }),
    ...pages.flatMap((p) => {
      const paths = pathsPerLocale("page", p.slug, p.translations);
      const languages = langMapForEntity("page", p.slug, p.translations);
      return entriesForLanguages(paths, languages, { changeFrequency: "monthly", priority: 0.4 });
    }),
  ];
}