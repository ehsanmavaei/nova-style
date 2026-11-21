"use client";

import { useState, useTransition } from "react";
import type { ShopLocale } from "@/i18n/config";
import { usePathname as useI18nPathname, useRouter as useI18nRouter } from "@/i18n/navigation";
import { useRouter as useNextRouter } from "next/navigation";
import { t } from "@/lib/i18n";
type Props = {
  current: ShopLocale;
  className?: string;
  compact?: boolean;
  /** Storefront: navigate to same path in the other locale. Admin: refresh only. */
  variant?: "storefront" | "admin";
};

export function LanguageSwitcher({
  current,
  className = "",
  compact = false,
  variant = "storefront",
}: Props) {
  const storefrontRouter = useI18nRouter();
  const storefrontPathname = useI18nPathname();
  const nextRouter = useNextRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function select(next: ShopLocale) {
    if (next === current || pending) {
      return;
    }
    setError(null);
    try {
      const res = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? t("errors.generic"));
        return;
      }
      startTransition(() => {
        if (variant === "storefront") {
          const search = typeof window !== "undefined" ? window.location.search : "";
          const path = `${storefrontPathname}${search}`;
          storefrontRouter.replace(path, { locale: next });
        } else {
          nextRouter.refresh();
        }
      });
    } catch {
      setError(t("errors.generic"));
    }
  }

  const other: ShopLocale = current === "fa" ? "en" : "fa";
  const label = other === "fa" ? t("locale.fa") : t("locale.en");

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <span className="sr-only">{t("locale.label")}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => void select(other)}
        className={`rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 ${
          compact ? "min-h-[36px]" : "min-h-[40px]"
        }`}
        aria-label={`${t("locale.label")}: ${label}`}
        data-testid="language-switcher"
      >
        {label}
      </button>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
