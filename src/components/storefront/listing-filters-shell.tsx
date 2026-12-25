"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { ListingFilters } from "@/components/storefront/listing-filters";
import { novaPrimaryButton } from "@/components/storefront/nova/nova-surface";

type Brand = { name: string; slug: string };
type AttrOption = {
  attributeSlug: string;
  attributeName: string;
  valueSlug: string;
  valueLabel: string;
};

type Props = {
  brands: Brand[];
  attributes: AttrOption[];
};

export function ListingFiltersShell({ brands, attributes }: Props) {
  const { t } = useShopI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2 lg:hidden">
        <button type="button" className={novaPrimaryButton} onClick={() => setOpen(true)}>
          {t("store.filters.title")}
        </button>
      </div>
      <aside className="hidden lg:block">
        <ListingFilters brands={brands} attributes={attributes} />
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={t("cart.close")}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 start-0 flex w-[min(100%,320px)] flex-col bg-[var(--page-bg)] shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <p className="font-semibold text-gray-900">{t("store.filters.title")}</p>
              <button type="button" className="text-sm text-gray-600" onClick={() => setOpen(false)}>
                {t("cart.close")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4" onClick={(e) => {
              if ((e.target as HTMLElement).closest('button[type="submit"]')) setOpen(false);
            }}>
              <ListingFilters brands={brands} attributes={attributes} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
