"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";

type Props = {
  locale: "fa" | "en";
  title: string;
  description?: string;
  urlPreview?: string;
};

const TITLE_SOFT = 60;
const DESC_SOFT = 160;

export function SerpPreview({ locale, title, description, urlPreview }: Props) {
  const { t } = useShopI18n();
  const titleLen = title.trim().length;
  const descLen = (description ?? "").trim().length;
  return (
    <div
      className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm"
      dir={locale === "fa" ? "rtl" : "ltr"}
      data-testid={`serp-preview-${locale}`}
    >
      <p className="mb-2 text-xs font-medium text-gray-500">{t("admin.seo.serpPreview", { locale: locale.toUpperCase() })}</p>
      {urlPreview ? <p className="truncate text-xs text-green-700">{urlPreview}</p> : null}
      <p className="truncate text-lg text-blue-800">{title.trim() || t("admin.seo.serpTitlePlaceholder")}</p>
      <p className="line-clamp-2 text-gray-600">{description?.trim() || t("admin.seo.serpDescPlaceholder")}</p>
      <p className="mt-2 text-xs text-gray-500">
        {t("admin.seo.titleLength", { count: titleLen, max: TITLE_SOFT })}
        {" · "}
        {t("admin.seo.descLength", { count: descLen, max: DESC_SOFT })}
      </p>
    </div>
  );
}