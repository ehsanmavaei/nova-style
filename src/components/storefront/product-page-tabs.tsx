"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";

const ProductReviewsBlock = dynamic(
  () => import("@/components/storefront/product-reviews-block").then((m) => m.ProductReviewsBlock),
  { loading: () => <div className="h-24 animate-pulse rounded-2xl bg-[var(--surface-muted)]" /> },
);
const ProductQuestionsBlock = dynamic(
  () => import("@/components/storefront/product-questions-block").then((m) => m.ProductQuestionsBlock),
  { loading: () => <div className="h-24 animate-pulse rounded-2xl bg-[var(--surface-muted)]" /> },
);

type Tab = "description" | "specs" | "reviews" | "qa";

type Props = {
  productSlug: string;
  description?: string | null;
  specs?: { label: string; value: string }[];
};

export function ProductPageTabs({ productSlug, description, specs = [] }: Props) {
  const { t } = useShopI18n();
  const [tab, setTab] = useState<Tab>("description");
  const items: { id: Tab; label: string }[] = [
    { id: "description", label: t("store.product.tabDescription") },
    { id: "specs", label: t("store.product.tabSpecs") },
    { id: "reviews", label: t("store.product.tabReviews") },
    { id: "qa", label: t("store.product.tabQa") },
  ];

  return (
    <section className="mt-10 space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-6">
      <div className="flex flex-wrap gap-2 border-b border-gray-100 pb-3" role="tablist">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`tab-trigger rounded-xl px-4 py-2 text-sm font-medium ${
              tab === item.id
                ? "tab-trigger-active bg-[var(--surface-muted)]"
                : "tab-trigger-inactive"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="min-h-[8rem] text-sm leading-7 text-gray-700">
        {tab === "description" ? (
          description ? (
            <p className="whitespace-pre-wrap">{description}</p>
          ) : (
            <p className="text-gray-500">{t("store.product.noDescription")}</p>
          )
        ) : null}
        {tab === "specs" ? (
          specs.length > 0 ? (
            <dl className="grid gap-2 sm:grid-cols-2">
              {specs.map((row) => (
                <div key={row.label} className="flex justify-between gap-3 rounded-xl bg-[var(--surface-muted)] px-3 py-2">
                  <dt className="text-gray-600">{row.label}</dt>
                  <dd className="font-medium text-gray-900">{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-gray-500">{t("store.product.noSpecs")}</p>
          )
        ) : null}
        {tab === "reviews" ? <ProductReviewsBlock productSlug={productSlug} /> : null}
        {tab === "qa" ? <ProductQuestionsBlock productSlug={productSlug} /> : null}
      </div>
    </section>
  );
}
