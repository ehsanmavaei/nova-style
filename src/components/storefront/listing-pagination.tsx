"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

type Props = { total: number; page: number; pageSize: number };

export function ListingPagination({ total, page, pageSize }: Props) {
  const { t } = useShopI18n();
  const params = useSearchParams();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) {
    return null;
  }

  function href(target: number) {
    const next = new URLSearchParams(params.toString());
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    const qs = next.toString();
    return qs ? `?${qs}` : "?";
  }

  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 text-sm" aria-label={t("store.listing.pages")}>
      {page > 1 && (
        <Link
          className="inline-flex min-h-[44px] items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm shadow-sm transition duration-150 hover:bg-gray-50 hover:border-[var(--color-primary)] active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          href={href(page - 1)}
        >
          {t("store.listing.prev")}
        </Link>
      )}
      <span className="text-gray-600">
        {t("store.listing.pageOf", { page: String(page), pages: String(pages) })}
      </span>
      {page < pages && (
        <Link
          className="inline-flex min-h-[44px] items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm shadow-sm transition duration-150 hover:bg-gray-50 hover:border-[var(--color-primary)] active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          href={href(page + 1)}
        >
          {t("store.listing.next")}
        </Link>
      )}
    </nav>
  );
}
