"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";

export function StoreSearchForm({ className = "" }: { className?: string }) {
  const { t } = useShopI18n();
  return (
    <form action="/search" method="get" className={`flex overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200 ${className}`}>
      <input
        type="search"
        name="q"
        placeholder={t("store.search.placeholder")}
        className="min-h-[44px] flex-1 border-0 bg-transparent px-4 text-sm text-gray-900 outline-none"
        aria-label={t("store.nav.search")}
      />
      <button
        type="submit"
        className="flex aspect-square min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--color-primary)] text-white"
        aria-label={t("store.nav.search")}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
          <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}