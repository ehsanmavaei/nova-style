"use client";

import { t } from "@/lib/i18n";

export function PrintButton() {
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
