import type { Metadata } from "next";
import { ProductCard } from "@/components/storefront/product-card";
import { SearchBox } from "@/components/storefront/search-box";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { t } from "@/lib/i18n";
import { searchProductsForStore } from "@/server/search/suggest";

export const metadata: Metadata = {
  title: t("store.search.title"),
  description: t("store.search.description"),
};

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const { items, total } = q.length >= 2 ? await searchProductsForStore(q, page) : { items: [], total: 0 };

  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden space-y-6`}>
      <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{t("store.search.title")}</h1>
      <SearchBox initialQ={q} />
      {q.length >= 2 && total === 0 && (
        <div className="rounded-2xl border border-gray-100 bg-[var(--surface-muted)] p-6 text-sm text-gray-700">
          <p className="font-medium text-gray-900">{t("store.search.noResultsTitle")}</p>
          <p className="mt-2">{t("store.search.noResultsBody")}</p>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            <li>{t("store.search.noResultsTipSpell")}</li>
            <li>{t("store.search.noResultsTipCategory")}</li>
          </ul>
        </div>
      )}
      {q.length >= 2 && total > 0 && (
        <>
          <p className="text-sm text-gray-500">{t("store.listing.count", { count: String(total) })}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
