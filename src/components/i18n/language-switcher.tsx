"use client";

import { useState, useTransition } from "react";
import type { ShopLocale } from "@/i18n/config";
import { usePathname as useI18nPathname } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { useRouter as useNextRouter } from "next/navigation";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";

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
  const { t } = useShopI18n();
  const storefrontPathname = useI18nPathname();
  const params = useParams();
  const paramLocale = params?.locale;
  const active: ShopLocale =
    typeof paramLocale === "string" && (paramLocale === "fa" || paramLocale === "en")
      ? paramLocale
      : current;
  const nextRouter = useNextRouter();
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function select(next: ShopLocale) {
    if (next === active || pending || loading) {
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const localeEndpoint = variant === "admin" ? "/api/admin/locale" : "/api/locale";
      const res = await fetch(localeEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ locale: next }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? t("errors.generic"));
        return;
      }
      if (variant === "storefront") {
        const search = typeof window !== "undefined" ? window.location.search : "";
        const href = localizeStorefrontPath(`${storefrontPathname}${search}`, next);
        window.location.assign(href);
        return;
      }
      startTransition(() => nextRouter.refresh());
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  const other: ShopLocale = active === "fa" ? "en" : "fa";
  const label = other === "fa" ? t("locale.fa") : t("locale.en");

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <span className="sr-only">{t("locale.label")}</span>
      <button
        type="button"
        disabled={pending || loading}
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