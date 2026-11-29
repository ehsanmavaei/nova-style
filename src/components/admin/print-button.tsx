"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";



export function PrintButton() {
  const { t } = useShopI18n();

  return (
    <button
      type="button"
      className="mb-4 rounded bg-gray-900 px-3 py-2 text-white"
      onClick={() => window.print()}
    >
      {t("admin.orders.print")}
    </button>
  );
}
