import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductListRow } from "@/components/storefront/product-list-row";
import { ListingFiltersShell } from "@/components/storefront/listing-filters-shell";
import { NovaBreadcrumb } from "@/components/storefront/nova/nova-breadcrumb";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { ListingPagination } from "@/components/storefront/listing-pagination";
import { ListingViewToggle } from "@/components/storefront/listing-view-toggle";
import { JsonLd } from "@/components/storefront/json-ld";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { breadcrumbJsonLd } from "@/lib/seo/json-ld";
import { categoryListingSeoPolicy } from "@/lib/seo/listing-meta";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { t } from "@/lib/i18n";
import { mapCategoryForStorefront } from "@/server/content/category-map";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { resolveActiveCategoryIdBySlug } from "@/server/content/resolve-category-slug";
import { categoryHrefLanguages } from "@/server/seo/entity-hreflang";
import { prisma } from "@/server/db/prisma";
import { listProductsInCategory, type ListingSort } from "@/server/storefront/catalog-listing";

export const revalidate = 300;

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function param(sp: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}

function parseFilters(sp: Record<string, string | string[] | undefined>) {
  const sort = param(sp, "sort") as ListingSort | undefined;
  const page = Number.parseInt(param(sp, "page") ?? "1", 10);
  const min = param(sp, "min");
  const max = param(sp, "max");
  return {
    brand: param(sp, "brand"),
    attr: param(sp, "attr"),
    sale: param(sp, "sale") === "1",
    stock:
      param(sp, "stock") === "in" || param(sp, "stock") === "out"
        ? (param(sp, "stock") as "in" | "out")
        : undefined,
    sort: sort === "price_asc" || sort === "price_desc" || sort === "name" ? sort : ("new" as ListingSort),
    page: Number.isFinite(page) ? page : 1,
    pageSize: 12,
    min: min ? Number.parseInt(min, 10) : undefined,
    max: max ? Number.parseInt(max, 10) : undefined,
  };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const sp = await searchParams;
  const { noindex } = categoryListingSeoPolicy(sp);
  const contentPrimary = await getContentPrimaryLocale();
  const categoryId = await resolveActiveCategoryIdBySlug(slug, locale);
  const row = categoryId
    ? await prisma.category.findFirst({
        where: { id: categoryId, deletedAt: null, isActive: true },
        select: {
          id: true,
          slug: true,
          name: true,
          translations: prismaTranslationWhere(locale, contentPrimary),
        },
      })
    : null;
  const category = row ? mapCategoryForStorefront(row, row.translations, locale, contentPrimary) : null;
  const canonicalSlug = category?.slug ?? slug;
  return buildStorefrontPageMetadata(locale, `/c/${canonicalSlug}`, {
    title: category?.seoTitle ?? (category ? `${category.name} | ${t("store.meta.listing")}` : slug),
    description: category?.seoDescription ?? category?.description ?? t("store.meta.listingDescription"),
    noindex,
    hreflangLanguages: categoryId ? await categoryHrefLanguages(categoryId) : undefined,
  });
}

export default async function CategoryListingPage({ params, searchParams }: Props) {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const sp = await searchParams;
  const view = param(sp, "view") === "list" ? "list" : "grid";
  const filters = parseFilters(sp);
  const data = await listProductsInCategory(slug, filters, locale);
  if (!data) {
    notFound();
  }

  const breadcrumb = breadcrumbJsonLd(locale, [
    { name: t("store.bottom.home"), href: "/" },
    { name: data.category.name },
  ]);

  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden`}>
      <JsonLd data={breadcrumb} />
      <NovaBreadcrumb
        items={[
          { label: t("store.bottom.home"), href: "/" },
          { label: data.category.name },
        ]}
      />
      <div className="mt-4 grid gap-6 lg:grid-cols-[260px_1fr]">
        <ListingFiltersShell brands={data.brands} attributes={data.attributes} />
        <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{data.category.name}</h1>
          <ListingViewToggle />
        </div>
        <p className="text-sm text-gray-500">{t("store.listing.count", { count: String(data.total) })}</p>
        {view === "list" ? (
          <div className="space-y-3">
            {data.products.map((p) => (
              <ProductListRow key={p.id} product={{ ...p, variants: p.variants, images: p.images }} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {data.products.map((p) => (
              <ProductCard key={p.id} product={{ ...p, variants: p.variants, images: p.images }} />
            ))}
          </div>
        )}
        <ListingPagination total={data.total} page={data.page} pageSize={data.pageSize} />
        </div>
      </div>
    </main>
  );
}
