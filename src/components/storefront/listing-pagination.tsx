"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { t } from "@/lib/i18n";

type Props = { total: number; page: number; pageSize: number };

export function ListingPagination({ total, page, pageSize }: Props) {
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
        <Link className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 hover:border-[var(--color-primary)]" href={href(page - 1)}>
          {t("store.listing.prev")}
        </Link>
      )}
      <span className="text-gray-600">
        {t("store.listing.pageOf", { page: String(page), pages: String(pages) })}
      </span>
      {page < pages && (
        <Link className="rounded border border-gray-200 px-3 py-1" href={href(page + 1)}>
          {t("store.listing.next")}
        </Link>
      )}
    </nav>
  );
}
