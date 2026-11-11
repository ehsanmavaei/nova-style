"use client";

import { t } from "@/lib/i18n";

export function AdminLogoutButton() {
  return (
    <button
      type="button"
      className="min-h-[44px] rounded-[var(--radius)] px-3 text-sm text-gray-700 hover:bg-gray-100"
      onClick={async () => {
        await fetch("/api/admin/auth/logout", { method: "POST" });
        window.location.href = "/admin/login";
      }}
    >
      {t("auth.staff.logout")}
    </button>
  );
}
