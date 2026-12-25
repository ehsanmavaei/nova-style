"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useEffect, useRef, useState } from "react";
import { mediaUrlFromKey } from "@/lib/media";
import { StorefrontImage } from "@/components/storefront/storefront-image";

type Slide = { keyThumb: string; keyLg: string; alt: string };

export function ProductGallery({ slides, productName }: { slides: Slide[]; productName: string }) {
  const { t } = useShopI18n();
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const touchStart = useRef<number | null>(null);

  const current = slides[index] ?? slides[0];

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen]);

  if (!current) {
    return <div className="flex aspect-square items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-gray-400">{productName}</div>;
  }

  return (
    <>
      <div
        className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--surface-muted)]"
        onTouchStart={(e) => {
          touchStart.current = e.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStart.current == null || slides.length < 2) return;
          const end = e.changedTouches[0]?.clientX ?? touchStart.current;
          const delta = end - touchStart.current;
          if (delta > 40) setIndex((i) => (i - 1 + slides.length) % slides.length);
          else if (delta < -40) setIndex((i) => (i + 1) % slides.length);
          touchStart.current = null;
        }}
      >
        <button type="button" className="relative h-full w-full" onClick={() => setZoomOpen(true)} aria-label={t("store.product.zoom")}>
          <StorefrontImage
            src={mediaUrlFromKey(current.keyLg)}
            alt={current.alt || productName}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 480px, 560px"
            priority
          />
        </button>
        {slides.length > 1 && (
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`h-2 w-2 rounded-full ${i === index ? "bg-[var(--color-primary)]" : "bg-white/80"}`}
                onClick={() => setIndex(i)}
                aria-label={t("store.product.slide", { n: String(i + 1) })}
              />
            ))}
          </div>
        )}
      </div>
      {slides.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {slides.map((s, i) => (
            <button
              key={s.keyLg + i}
              type="button"
              onClick={() => setIndex(i)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--surface-muted)] ${i === index ? "border-[var(--color-primary)]" : "border-transparent"}`}
              aria-label={t("store.product.slide", { n: String(i + 1) })}
            >
              <StorefrontImage
                src={mediaUrlFromKey(s.keyThumb)}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomOpen(false)}
        >
          <div className="relative h-[80vh] w-full max-w-5xl">
            <StorefrontImage
              src={mediaUrlFromKey(current.keyLg)}
              alt={current.alt || productName}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>
        </div>
      )}
    </>
  );
}