"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StockFilter } from "@/lib/inventory/stock-filter";

type Props = {
  stock: StockFilter;
  q: string;
};

export function InventoryToolbar({ stock, q }: Props) {
  const { t } = useShopI18n();

  const router = useRouter();
  const [query, setQuery] = useState(q);

  function href(nextStock: StockFilter, nextQ = q) {
    const p = new URLSearchParams();
    if (nextStock !== "all") p.set("stock", nextStock);
    if (nextQ.trim()) p.set("q", nextQ.trim());
    const s = p.toString();
    return s ? `/admin/inventory?${s}` : "/admin/inventory";
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(href(stock, query));
  }

  const exportHref = `/api/admin/inventory/export?${new URLSearchParams({
    ...(stock !== "all" ? { stock } : {}),
    ...(q.trim() ? { q: q.trim() } : {}),
  }).toString()}`;

  const filters: { key: StockFilter; label: string }[] = [
    { key: "all", label: t("inventory.filterAll") },
    { key: "low", label: t("inventory.filterLow") },
    { key: "out", label: t("inventory.filterOut") },
    { key: "in", label: t("inventory.filterIn") },
  ];

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={href(f.key)}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              stock === f.key
                ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <form className="flex flex-wrap items-end gap-2" onSubmit={onSearch}>
        <label className="space-y-1 text-sm">
          <span className="sr-only">{t("inventory.search")}</span>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("inventory.searchPlaceholder")}
            className="min-w-48"
          />
        </label>
        <Button type="submit" variant="secondary">
          {t("inventory.search")}
        </Button>
        <ButtonLink href={exportHref} variant="secondary">
          {t("inventory.exportCsv")}
        </ButtonLink>
      </form>
    </div>
  );
}

function ButtonLink({
  href,
  variant,
  children,
}: {
  href: string;
  variant: "primary" | "secondary";
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={
        variant === "primary"
          ? "inline-flex items-center justify-center rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white"
          : "inline-flex items-center justify-center rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
      }
    >
      {children}
    </a>
  );
}
