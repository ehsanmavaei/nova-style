"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { ButtonLink } from "@/components/ui/button";
import { formatCount } from "@/lib/money/format-count";

type Props = {
  page: number;
  totalPages: number;
  baseQuery: URLSearchParams;
};

function pageHref(base: URLSearchParams, page: number) {
  const qs = new URLSearchParams(base);
  if (page <= 1) {
    qs.delete("page");
  } else {
    qs.set("page", String(page));
  }
  const s = qs.toString();
  return s ? `/admin/products?${s}` : "/admin/products";
}

export function ProductsTablePagination({ page, totalPages, baseQuery }: Props) {
  const { t } = useShopI18n();
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label={t("store.listing.pages")}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3"
    >
      <p className="text-sm text-gray-600">
        {t("store.listing.pageOf", { page: formatCount(page), pages: formatCount(totalPages) })}
      </p>
      <div className="flex flex-wrap gap-2">
        <ButtonLink
          href={pageHref(baseQuery, page - 1)}
          variant="secondary"
          className={`min-h-9 ${page <= 1 ? "pointer-events-none opacity-50" : ""}`}
          aria-disabled={page <= 1}
        >
          {t("store.listing.prev")}
        </ButtonLink>
        <ButtonLink
          href={pageHref(baseQuery, page + 1)}
          variant="secondary"
          className={`min-h-9 ${page >= totalPages ? "pointer-events-none opacity-50" : ""}`}
          aria-disabled={page >= totalPages}
        >
          {t("store.listing.next")}
        </ButtonLink>
      </div>
    </nav>
  );
}
