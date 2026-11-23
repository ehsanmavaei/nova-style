"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { textDirection } from "@/i18n/config";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RouteProgress() {
  const locale = useLocale();
  const dir = textDirection(locale as "fa" | "en");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navKey = `${pathname}?${searchParams.toString()}`;

  const clearTrickle = useCallback(() => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (hideRef.current) {
      clearTimeout(hideRef.current);
      hideRef.current = null;
    }
    clearTrickle();
    setVisible(true);
    const reduced = prefersReducedMotion();
    setProgress(reduced ? 70 : 12);
    if (!reduced) {
      trickleRef.current = setInterval(() => {
        setProgress((p) => (p >= 88 ? p : p + Math.random() * 8));
      }, 350);
    }
  }, [clearTrickle]);

  useEffect(() => {
    clearTrickle();
    setProgress(100);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, prefersReducedMotion() ? 80 : 220);
    return () => {
      if (hideRef.current) clearTimeout(hideRef.current);
    };
  }, [navKey, clearTrickle]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented) return;
      const el = e.target as Element | null;
      const anchor = el?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const samePath = url.pathname === pathname;
      const sameSearch = url.search === window.location.search;
      if (samePath && sameSearch) return;
      start();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, start]);

  useEffect(() => () => clearTrickle(), [clearTrickle]);

  if (!visible && progress === 0) {
    return null;
  }

  const reduced = typeof window !== "undefined" && prefersReducedMotion();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-transparent"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-hidden={!visible}
    >
      <div
        className={`h-full bg-[var(--color-primary)] ${reduced ? "" : "transition-[width] duration-200 ease-out"}`}
        style={{
          width: `${progress}%`,
          transformOrigin: dir === "rtl" ? "right center" : "left center",
        }}
      />
    </div>
  );
}