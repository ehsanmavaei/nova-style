"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Brand = { name: string; slug: string };
type AttrOption = {
  attributeSlug: string;
  attributeName: string;
  valueSlug: string;
  valueLabel: string;
};

type Props = {
  brands: Brand[];
  attributes: AttrOption[];
};

export function ListingFilters({ brands, attributes }: Props) {
  const { t } = useShopI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function apply(form: HTMLFormElement) {
    const fd = new FormData(form);
    const next = new URLSearchParams();
    for (const [k, v] of fd.entries()) {
      const val = String(v).trim();
      if (val) next.set(k, val);
    }
    if (!fd.get("sale")) next.delete("sale");
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <form
      className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 text-sm shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
    >
      <p className="font-medium text-gray-900">{t("store.filters.title")}</p>
      <input type="hidden" name="view" value={params.get("view") ?? ""} />
      {attributes.length > 0 && (
        <label className="block space-y-1">
          <span>{t("store.filters.attribute")}</span>
          <select
            name="attr"
            defaultValue={params.get("attr") ?? ""}
            className="w-full rounded-md border border-gray-200 px-2 py-2"
          >
            <option value="">{t("store.filters.allAttributes")}</option>
            {attributes.map((a) => (
              <option key={`${a.attributeSlug}:${a.valueSlug}`} value={`${a.attributeSlug}:${a.valueSlug}`}>
                {a.attributeName}: {a.valueLabel}
              </option>
            ))}
          </select>
        </label>
      )}
      {brands.length > 0 && (
        <label className="block space-y-1">
          <span>{t("store.filters.brand")}</span>
          <select
            name="brand"
            defaultValue={params.get("brand") ?? ""}
            className="w-full rounded-md border border-gray-200 px-2 py-2"
          >
            <option value="">{t("store.filters.allBrands")}</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block space-y-1">
        <span>{t("store.filters.stock")}</span>
        <select
          name="stock"
          defaultValue={params.get("stock") ?? ""}
          className="w-full rounded-md border border-gray-200 px-2 py-2"
        >
          <option value="">{t("store.filters.stockAny")}</option>
          <option value="in">{t("store.filters.stockIn")}</option>
          <option value="out">{t("store.filters.stockOut")}</option>
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="sale" value="1" defaultChecked={params.get("sale") === "1"} />
        <span>{t("store.filters.saleOnly")}</span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span>{t("store.filters.minPrice")}</span>
          <Input name="min" type="number" defaultValue={params.get("min") ?? ""} dir="ltr" />
        </label>
        <label className="space-y-1">
          <span>{t("store.filters.maxPrice")}</span>
          <Input name="max" type="number" defaultValue={params.get("max") ?? ""} dir="ltr" />
        </label>
      </div>
      <label className="block space-y-1">
        <span>{t("store.filters.sort")}</span>
        <select
          name="sort"
          defaultValue={params.get("sort") ?? "new"}
          className="w-full rounded-md border border-gray-200 px-2 py-2"
        >
          <option value="new">{t("store.filters.sortNew")}</option>
          <option value="price_asc">{t("store.filters.sortPriceAsc")}</option>
          <option value="price_desc">{t("store.filters.sortPriceDesc")}</option>
          <option value="name">{t("store.filters.sortName")}</option>
        </select>
      </label>
      <Button type="submit" className="w-full">
        {t("store.filters.apply")}
      </Button>
    </form>
  );
}
