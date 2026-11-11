"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { mediaUrlFromKey } from "@/lib/media";
import type { StoreBanner } from "@/components/storefront/homepage-banner-row";

export function NovaHomeHeroSlider({ banners }: { banners: StoreBanner[] }) {
  const [index, setIndex] = useState(0);
  const active = banners[index] ?? banners[0];
  const go = useCallback(
    (i: number) => {
      if (!banners.length) return;
      setIndex(((i % banners.length) + banners.length) % banners.length);
    },
    [banners.length],
  );

  if (!active) return null;

  const ctaHref = active.link ?? "/search";
  const subtitle = "در کالکشن بهار نوا استایل";

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#f7f8fa] via-[#f2f3f6] to-[#eceef2] px-4 py-5 md:h-[min(450px,52vw)] md:px-8 md:py-8">
      <HeroSparkles />
      <div className="relative flex h-full flex-col gap-5 md:flex-row md:items-stretch md:gap-8">
        <div className="flex flex-1 flex-col items-start justify-center gap-3 text-start md:max-w-[46%] md:py-2">
          <h1 className="text-xl font-bold leading-snug text-gray-900 md:text-[1.65rem]">{active.title}</h1>
          <p className="max-w-md text-sm leading-7 text-gray-600 md:text-base">{subtitle}</p>
          <Link
            href={ctaHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[var(--color-primary)] px-8 text-sm font-medium text-white transition hover:opacity-95"
          >
            مشاهده محصولات
          </Link>
        </div>
        <div className="relative min-h-[200px] flex-1 overflow-hidden rounded-2xl bg-white/40 md:min-h-0">
          <Image
            src={mediaUrlFromKey(active.imageKey)}
            alt="مانکن پیراهن روی رگال"
            fill
            className="object-cover object-left"
            sizes="(max-width: 768px) 55vw, 620px"
          />
        </div>
      </div>
      {banners.length > 1 ? (
        <div className="mt-4 flex justify-center gap-2 md:mt-5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`اسلاید ${i + 1}`}
              onClick={() => go(i)}
              className={`h-2 rounded-full transition ${i === index ? "w-6 bg-[var(--color-primary)]" : "w-2 bg-gray-300"}`}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex justify-center gap-2 md:mt-5" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-2 rounded-full ${i === 0 ? "w-6 bg-[var(--color-primary)]" : "w-2 bg-gray-300"}`} />
          ))}
        </div>
      )}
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
          className="pointer-events-none absolute text-[var(--color-primary)] opacity-30"
          style={{ top: d.top, left: d.left, fontSize: d.size }}
          aria-hidden
        >
          +
        </span>
      ))}
    </>
  );
}
