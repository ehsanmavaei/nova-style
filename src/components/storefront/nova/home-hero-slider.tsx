"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { mediaUrlFromKey } from "@/lib/media";
import { useLocale } from "next-intl";
import { textDirection } from "@/i18n/config";
import type { StoreBanner } from "@/components/storefront/homepage-banner-row";

const AUTO_MS = 6000;
const SWIPE_PX = 48;
const FADE_MS = 600;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return reduced;
}

function preloadBannerImages(banner: StoreBanner) {
  const mobile = mediaUrlFromKey(banner.mobileImageKey ?? banner.imageKey);
  const desktop = mediaUrlFromKey(banner.imageKey);
  for (const src of [mobile, desktop]) {
    const img = new window.Image();
    img.src = src;
  }
}

export function NovaHomeHeroSlider({ banners }: { banners: StoreBanner[] }) {
  const { t } = useShopI18n();
  const dir = textDirection(useLocale() as "fa" | "en");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const multi = banners.length > 1;
  const fadeEnabled = multi && !reducedMotion;

  const go = useCallback(
    (i: number) => {
      if (!multi) return;
      setIndex(((i % banners.length) + banners.length) % banners.length);
    },
    [banners.length, multi],
  );

  const goNext = useCallback(() => go(index + 1), [go, index]);
  const goPrev = useCallback(() => go(index - 1), [go, index]);

  useEffect(() => {
    if (!multi || paused) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % banners.length);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [banners.length, multi, paused]);

  useEffect(() => {
    if (banners.length === 0) return;
    const next = banners[(index + 1) % banners.length];
    if (next) preloadBannerImages(next);
  }, [index, banners]);

  if (banners.length === 0) return null;

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start == null || !multi) return;
    const end = e.changedTouches[0]?.clientX ?? start;
    const delta = end - start;
    if (Math.abs(delta) < SWIPE_PX) return;
    const swipeNext = dir === "rtl" ? delta > 0 : delta < 0;
    if (swipeNext) goNext();
    else goPrev();
  }

  return (
    <section
      className="relative flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-[#f7f8fa] via-[#f2f3f6] to-[#eceef2] px-4 py-5 md:h-[min(450px,52vw)] md:px-8 md:py-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {fadeEnabled ? (
        <style>{`
          @keyframes nova-hero-img-zoom {
            from { transform: scale(1.03); }
            to { transform: scale(1); }
          }
          .nova-hero-slide-active .nova-hero-zoom-img {
            animation: nova-hero-img-zoom ${AUTO_MS}ms ease-out forwards;
          }
        `}</style>
      ) : null}
      <HeroSparkles />
      <div className="relative min-h-[280px] flex-1 md:min-h-0">
        {banners.map((banner, i) => {
          const isActive = i === index;
          const ctaHref = banner.link ?? "/search";
          const subtitle = banner.subtitle?.trim() ?? "";
          const ctaLabel = banner.ctaLabel?.trim() || t("store.sections.viewProducts");
          const desktopKey = banner.imageKey;
          const mobileKey = banner.mobileImageKey ?? banner.imageKey;
          const isFirst = i === 0;

          return (
            <div
              key={banner.id}
              className={[
                "absolute inset-0 flex h-full flex-col gap-5 md:flex-row md:items-stretch md:gap-8",
                fadeEnabled
                  ? "transition-opacity ease-in-out motion-reduce:transition-none"
                  : "",
                isActive ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0",
              ].join(" ")}
              style={fadeEnabled ? { transitionDuration: `${FADE_MS}ms` } : undefined}
              aria-hidden={!isActive}
            >
              <div className="flex flex-1 flex-col items-start justify-center gap-3 text-start md:max-w-[46%] md:py-2">
                <h1 className="text-xl font-bold leading-snug text-gray-900 md:text-[1.65rem]">{banner.title}</h1>
                {subtitle ? (
                  <p className="max-w-md text-sm leading-7 text-gray-600 md:text-base">{subtitle}</p>
                ) : null}
                <Link
                  href={ctaHref}
                  tabIndex={isActive ? undefined : -1}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[var(--color-primary)] px-8 text-sm font-medium text-white transition hover:opacity-95"
                >
                  {ctaLabel}
                </Link>
              </div>
              <div
                className={[
                  "relative min-h-[200px] flex-1 overflow-hidden rounded-2xl bg-white/40 md:min-h-0",
                  isActive && fadeEnabled ? "nova-hero-slide-active" : "",
                ].join(" ")}
              >
                <Image
                  src={mediaUrlFromKey(mobileKey)}
                  alt={banner.title}
                  fill
                  className={[
                    "object-cover object-left md:hidden",
                    fadeEnabled ? "nova-hero-zoom-img" : "",
                  ].join(" ")}
                  sizes="100vw"
                  priority={isFirst}
                  loading={isFirst ? undefined : "lazy"}
                  fetchPriority={isFirst ? "high" : "low"}
                />
                <Image
                  src={mediaUrlFromKey(desktopKey)}
                  alt={banner.title}
                  fill
                  className={[
                    "hidden object-cover object-left md:block",
                    fadeEnabled ? "nova-hero-zoom-img" : "",
                  ].join(" ")}
                  sizes="620px"
                  priority={isFirst}
                  loading={isFirst ? undefined : "lazy"}
                  fetchPriority={isFirst ? "high" : "low"}
                />
              </div>
            </div>
          );
        })}
      </div>
      {multi ? (
        <div className="relative z-20 mt-4 flex justify-center gap-2 md:mt-5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={t("store.sections.slideN", { n: i + 1 })}
              aria-current={i === index}
              onClick={() => go(i)}
              className={`h-2 rounded-full transition ${i === index ? "w-6 bg-[var(--color-primary)]" : "w-2 bg-gray-300"}`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function HeroSparkles() {
  const dots = [
    { top: "12%", left: "8%", size: 12 },
    { top: "18%", left: "22%", size: 8 },
    { top: "28%", left: "14%", size: 6 },
    { top: "8%", left: "38%", size: 10 },
  ];
  return (
    <>
      {dots.map((d, i) => (
        <span
          key={i}
          className="pointer-events-none absolute z-[1] text-[var(--color-primary)] opacity-30"
          style={{ top: d.top, left: d.left, fontSize: d.size }}
          aria-hidden
        >
          +
        </span>
      ))}
    </>
  );
}