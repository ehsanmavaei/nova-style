"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CategoryFallbackIcon } from "@/components/storefront/nova/category-fallback-icon";
import { categoryImageMdUrl } from "@/lib/catalog/category-image-url";
import type { HomeCategoryStripItem } from "@/server/storefront/home-category-strip";

type Props = {
  items: HomeCategoryStripItem[];
};

function scrollCapacity(el: HTMLElement): number {
  return Math.max(0, el.scrollWidth - el.clientWidth);
}

export function CategoryStripScroller({ items }: Props) {
  const { t } = useShopI18n();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollStart: 0, moved: false });
  const [overflow, setOverflow] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  const refreshScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = scrollCapacity(el);
    const hasOverflow = max > 2;
    setOverflow(hasOverflow);
    if (!hasOverflow) {
      setAtStart(true);
      setAtEnd(true);
      return;
    }
    const pos = Math.abs(el.scrollLeft);
    setAtStart(pos <= 2);
    setAtEnd(pos >= max - 2);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    refreshScrollState();
    const ro = new ResizeObserver(() => refreshScrollState());
    ro.observe(el);
    el.addEventListener("scroll", refreshScrollState, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", refreshScrollState);
    };
  }, [items, refreshScrollState]);

  const scrollByStep = useCallback((dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(":scope > a");
    const step = card ? card.offsetWidth + 12 : 120;
    const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const delta = rtl ? -dir * step : dir * step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    if (!el || !overflow || e.button !== 0) return;
    dragRef.current = { active: true, startX: e.clientX, scrollStart: el.scrollLeft, moved: false };
    el.setPointerCapture(e.pointerId);
    el.classList.add("cursor-grabbing");
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    const drag = dragRef.current;
    if (!el || !drag.active) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 4) drag.moved = true;
    el.scrollLeft = drag.scrollStart - dx;
  };

  const endDrag = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    if (!el || !dragRef.current.active) return;
    dragRef.current.active = false;
    el.releasePointerCapture(e.pointerId);
    el.classList.remove("cursor-grabbing");
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.moved = false;
    }
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl bg-[var(--surface-muted)] px-1 py-4 md:px-4 md:py-5" aria-label={t("store.aria.categories")}>
      <div className="relative">
        {overflow ? (
          <>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              disabled={atStart}
              className="absolute start-0 top-[28%] z-20 hidden h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-lg text-gray-700 shadow-md transition hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 md:flex"
              aria-label={t("store.aria.carouselPrev")}
            >
              ›
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              disabled={atEnd}
              className="absolute end-0 top-[28%] z-20 hidden h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-lg text-gray-700 shadow-md transition hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 md:flex"
              aria-label={t("store.aria.carouselNext")}
            >
              ‹
            </button>
            <div
              className="pointer-events-none absolute inset-y-3 start-0 z-10 hidden w-10 bg-gradient-to-l from-[var(--surface-muted)] to-transparent md:block"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-y-3 end-0 z-10 hidden w-10 bg-gradient-to-r from-[var(--surface-muted)] to-transparent md:block"
              aria-hidden
            />
          </>
        ) : null}

        <div
          ref={scrollerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          className={[
            "flex gap-3 overflow-x-auto scroll-smooth px-2 pb-1 pt-0 [scrollbar-width:thin] md:gap-4 md:px-8",
            "[&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300",
            overflow ? "cursor-grab snap-x snap-mandatory" : "justify-center",
            overflow ? "" : "[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]",
          ].join(" ")}
        >
          {items.map((item) => (
            <CategoryStripCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryStripCard({ item }: { item: HomeCategoryStripItem }) {
  const imageUrl = categoryImageMdUrl(item.imageKey);

  return (
    <Link
      href={item.href}
      className="group flex w-24 shrink-0 snap-start flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] md:w-[7.5rem]"
    >
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--color-primary)]/8 md:h-[5.5rem] md:w-[5.5rem]">
        {imageUrl ? (
          <StorefrontImage
            src={imageUrl}
            alt={item.name}
            width={176}
            height={176}
            loading="lazy"
            className="h-full w-full object-cover"
            sizes="(max-width: 768px) 64px, 88px"
          />
        ) : (
          <CategoryFallbackIcon slug={item.slug} iconName={item.iconName} compact />
        )}
      </span>
      <span className="line-clamp-2 w-full text-[14px] font-medium leading-snug text-gray-900 md:text-[15px]">
        {item.name}
      </span>
    </Link>
  );
}

export function CategoryStripSkeleton() {
  return (
    <section className="rounded-3xl bg-[var(--surface-muted)] px-3 py-4 md:px-8 md:py-5" aria-hidden>
      <div className="flex gap-3 overflow-hidden md:gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex w-24 shrink-0 flex-col items-center gap-2 rounded-2xl bg-white p-3 md:w-[7.5rem]"
          >
            <div className="h-16 w-16 animate-pulse rounded-2xl bg-gray-200 md:h-[5.5rem] md:w-[5.5rem]" />
            <div className="h-3.5 w-14 animate-pulse rounded bg-gray-200" />
          </div>
        ))}
      </div>
    </section>
  );
}