"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { usePathname } from "@/i18n/navigation";

export function ListingViewToggle() {
  const { t } = useShopI18n();
  const pathname = usePathname();
  const params = useSearchParams();
  const view = params.get("view") === "list" ? "list" : "grid";

  function href(nextView: "grid" | "list") {
    const sp = new URLSearchParams(params.toString());
    if (nextView === "grid") sp.delete("view");
    else sp.set("view", "list");
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div className="flex gap-2 text-sm">
      <Link
        href={href("grid")}
        className={`rounded-xl border px-3 py-1.5 ${view === "grid" ? "border-[var(--color-primary)] bg-[var(--surface-muted)] text-[var(--color-primary)]" : "border-gray-200 bg-white text-gray-600"}`}
      >
        {t("store.listing.viewGrid")}
      </Link>
      <Link
        href={href("list")}
        className={`rounded-xl border px-3 py-1.5 ${view === "list" ? "border-[var(--color-primary)] bg-[var(--surface-muted)] text-[var(--color-primary)]" : "border-gray-200 bg-white text-gray-600"}`}
      >
        {t("store.listing.viewList")}
      </Link>
    </div>
  );
}
