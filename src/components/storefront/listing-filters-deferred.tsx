"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import dynamic from "next/dynamic";

const ListingFilters = dynamic(
  () => import("@/components/storefront/listing-filters").then((m) => m.ListingFilters),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-[var(--radius)] border border-gray-100 bg-gray-50" aria-hidden />
    ),
  },
);

const ListingViewToggle = dynamic(
  () => import("@/components/storefront/listing-view-toggle").then((m) => m.ListingViewToggle),
  { ssr: false, loading: () => <span className="inline-block h-9 w-20" aria-hidden /> },
);

const ListingPagination = dynamic(
  () => import("@/components/storefront/listing-pagination").then((m) => m.ListingPagination),
  { ssr: false, loading: () => null },
);

type Brand = { name: string; slug: string };
type AttrOption = {
  attributeSlug: string;
  attributeName: string;
  valueSlug: string;
  valueLabel: string;
};

export function ListingFiltersAside({
  brands,
  attributes,
}: {
  brands: Brand[];
  attributes: AttrOption[];
}) {
  const { t } = useShopI18n();
  return (
    <aside aria-label={t("store.filters.title")}>
      <ListingFilters brands={brands} attributes={attributes} />
    </aside>
  );
}

export { ListingViewToggle, ListingPagination };
