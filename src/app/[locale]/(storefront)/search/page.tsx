import type { Metadata } from "next";
import { ProductCard } from "@/components/storefront/product-card";
import { SearchBox } from "@/components/storefront/search-box";
import { SearchCategoryFilter } from "@/components/storefront/search-category-filter";
import { ListingPagination } from "@/components/storefront/listing-pagination";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { t } from "@/lib/i18n";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { searchSeoPolicy } from "@/lib/seo/listing-meta";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { browsePublishedProducts, type BrowseSort } from "@/server/search/browse";
import { loadStoreShellData } from "@/server/storefront/nav";
import { searchProductsForStore } from "@/server/search/suggest";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string; category?: string; sort?: string }>;
};

function parseBrowseSort(raw?: string): BrowseSort {
  return raw === "sale" ? "sale" : "new";
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const locale = bindRequestI18nFromParam((await params).locale);
  const sp = await searchParams;
  const { canonicalPath, noindex } = searchSeoPolicy(sp);
  const q = (sp.q ?? "").trim();
  const title = q.length >= 2 ? `${q} | ${t("store.search.title")}` : t("store.search.title");
  return buildStorefrontPageMetadata(locale, canonicalPath, {
    title,
    description: t("store.search.description"),
    noindex,
  });
}

export default async function SearchPage({ params, searchParams }: Props) {
  bindRequestI18nFromParam((await params).locale);
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const categorySlug = sp.category?.trim() || undefined;
  const sort = parseBrowseSort(sp.sort);

  const isSearch = q.length >= 2;

  let items: Awaited<ReturnType<typeof searchProductsForStore>>["items"] | Awaited<
    ReturnType<typeof browsePublishedProducts>
  >["items"];
  let total: number;
  let navCategories: Awaited<ReturnType<typeof loadStoreShellData>>["navCategories"] = [];

  if (isSearch) {
    const locale = await resolveLocale();
    ({ items, total } = await searchProductsForStore(q, locale, page));
  } else {
    const locale = await resolveLocale();
    const [browse, shell] = await Promise.all([
      browsePublishedProducts({ page, categorySlug, sort }, locale),
      loadStoreShellData(locale),
    ]);
    ({ items, total } = browse);
    navCategories = shell.navCategories;
  }

  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden space-y-6`}>
      <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{t("store.search.title")}</h1>
      <SearchBox initialQ={q} />
      {!isSearch ? <SearchCategoryFilter categories={navCategories} activeSlug={categorySlug} sort={sort} /> : null}
      {isSearch && total === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-[var(--surface-muted)] p-6 text-sm text-gray-700">
          <p className="font-medium text-gray-900">{t("store.search.noResultsTitle")}</p>
          <p className="mt-2">{t("store.search.noResultsBody")}</p>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            <li>{t("store.search.noResultsTipSpell")}</li>
            <li>{t("store.search.noResultsTipCategory")}</li>
          </ul>
        </div>
      ) : null}
      {!isSearch && total === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-[var(--surface-muted)] p-6 text-sm text-gray-700">
          <p className="font-medium text-gray-900">{t("store.search.emptyCatalogTitle")}</p>
          <p className="mt-2">{t("store.search.emptyCatalogBody")}</p>
        </div>
      ) : null}
      {total > 0 ? (
        <>
          <p className="text-sm text-gray-500">{t("store.listing.count", { count: String(total) })}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} showDiscountBadge={!isSearch && sort === "sale"} />
            ))}
          </div>
          <ListingPagination total={total} page={page} pageSize={24} />
        </>
      ) : null}
    </main>
  );
}