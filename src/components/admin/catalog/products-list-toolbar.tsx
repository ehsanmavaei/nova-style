"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button, ButtonLink } from "@/components/ui/button";
import { PRODUCT_STATUS_OPTIONS } from "@/lib/admin/status-labels";

type CategoryOption = { id: string; name: string };

type Props = {
  q: string;
  categoryId: string;
  status: string;
  missingEn: boolean;
  categories: CategoryOption[];
  showMissingEn?: boolean;
};

export function ProductsListToolbar({
  q,
  categoryId,
  status,
  missingEn,
  categories,
  showMissingEn = true,
}: Props) {
  const { t } = useShopI18n();
  return (
    <form method="get" className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
      <div className="min-w-[12rem] flex-1">
        <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="products-q">
          {t("store.search.placeholder")}
        </label>
        <Input id="products-q" name="q" defaultValue={q} placeholder={t("catalog.products.searchPlaceholder")} />
      </div>
      <div className="min-w-[10rem] flex-1">
        <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="products-category">
          {t("catalog.products.category")}
        </label>
        <Select id="products-category" name="category" defaultValue={categoryId}>
          <option value="">{t("catalog.products.allCategories")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="min-w-[10rem] flex-1">
        <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="products-status">
          {t("catalog.products.status")}
        </label>
        <Select id="products-status" name="status" defaultValue={status}>
          <option value="">{t("catalog.products.allStatuses")}</option>
          {PRODUCT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {t(`admin.status.product.${s}`)}
            </option>
          ))}
        </Select>
      </div>
      {showMissingEn ? (
        <div className="min-w-[10rem] flex-1">
          <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="products-missing-en">
            {t("admin.localized.enStatus.missing")}
          </label>
          <Select id="products-missing-en" name="missingEn" defaultValue={missingEn ? "1" : ""}>
            <option value="">{t("catalog.products.allStatuses")}</option>
            <option value="1">{t("admin.localized.filterMissingEn")}</option>
          </Select>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t("store.filters.apply")}</Button>
        {q || categoryId || status || (showMissingEn && missingEn) ? (
          <ButtonLink href="/admin/products" variant="secondary">
            {t("catalog.products.clearFilters")}
          </ButtonLink>
        ) : null}
      </div>
      <div className="flex flex-1 flex-wrap justify-end gap-2 lg:ms-auto">
        {showMissingEn ? (
          <ButtonLink href="/api/admin/products/export-missing-en" variant="secondary">
            {t("admin.localized.filterMissingEn")} CSV
          </ButtonLink>
        ) : null}
        <ButtonLink href="/admin/products/import" variant="secondary">
          {t("admin.nav.importCsv")}
        </ButtonLink>
        <ButtonLink href="/admin/products/new">{t("catalog.products.new")}</ButtonLink>
      </div>
    </form>
  );
}
