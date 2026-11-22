"use client";

import { useCallback, useRef } from "react";
import { NovaProductCard } from "@/components/storefront/nova/nova-product-card";
import {
  filterProductsForHomeCarousel,
  MIN_HOME_CAROUSEL_PRODUCTS,
} from "@/lib/homepage/carousel-products";
import type { Product, ProductImage, ProductVariant } from "@prisma/client";
import { t } from "@/lib/i18n";

type ProductRow = Product & { variants: ProductVariant[]; images: ProductImage[] };

type Props = {
  products: ProductRow[];
  showDiscountBadge?: boolean;
};

export function NovaProductCarousel({ products, showDiscountBadge }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const visible = filterProductsForHomeCarousel(products);

  const scroll = useCallback((dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(":scope > div");
    const step = card ? card.offsetWidth + 16 : 280;
    const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const delta = rtl ? -dir * step : dir * step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  }, []);

  if (visible.length < MIN_HOME_CAROUSEL_PRODUCTS) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scroll(1)}
        className="absolute -start-2 top-[32%] z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-base text-gray-700 shadow-md md:flex"
        aria-label={t("store.aria.carouselPrev")}
      >
        ›
      </button>
      <button
        type="button"
        onClick={() => scroll(-1)}
        className="absolute -end-2 top-[32%] z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-base text-gray-700 shadow-md md:flex"
        aria-label={t("store.aria.carouselNext")}
      >
        ‹
      </button>
      <div
        ref={scrollerRef}
        className="flex gap-4 overflow-x-auto pb-2 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visible.map((p) => (
          <div key={p.id} className="w-[44vw] shrink-0 sm:w-[11.75rem] md:w-[calc((100%-4rem)/5)] md:max-w-[15rem]">
            <NovaProductCard product={p} showDiscountBadge={showDiscountBadge} className="w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
