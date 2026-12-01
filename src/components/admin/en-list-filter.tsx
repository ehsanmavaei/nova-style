"use client";

import { useAdminBilingual } from "@/components/admin/admin-store-locale-provider";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Button, ButtonLink } from "@/components/ui/button";

type Props = {
  basePath: string;
  missingEn: boolean;
  extraQuery?: Record<string, string>;
};

export function EnListFilter({ basePath, missingEn, extraQuery = {} }: Props) {
  const bilingual = useAdminBilingual();
  const { t } = useShopI18n();
  if (!bilingual) {
    return null;
  }
  const qs = new URLSearchParams(extraQuery);
  if (missingEn) qs.set("missingEn", "1");
  const href = qs.toString() ? `${basePath}?${qs}` : basePath;
  return (
    <form method="get" className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
      {Object.entries(extraQuery).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className="flex items-center gap-2">
        <input type="checkbox" name="missingEn" value="1" defaultChecked={missingEn} />
        {t("admin.localized.filterMissingEn")}
      </label>
      <Button type="submit">{t("store.filters.apply")}</Button>
      {missingEn ? (
        <ButtonLink href={href.replace(/\?missingEn=1&?|&?missingEn=1/, "").replace(/\?$/, "") || basePath} variant="secondary">
          {t("catalog.products.clearFilters")}
        </ButtonLink>
      ) : null}
    </form>
  );
}