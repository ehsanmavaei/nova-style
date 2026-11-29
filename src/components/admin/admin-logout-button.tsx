"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";



export function AdminLogoutButton() {
  const { t } = useShopI18n();

  return (
    <button
      type="button"
      className="nav-link min-h-[44px] text-gray-700 hover:bg-gray-100 active:bg-gray-200/80"
      onClick={async () => {
        await fetch("/api/admin/auth/logout", { method: "POST" });
        window.location.href = "/admin/login";
      }}
    >
      {t("auth.staff.logout")}
    </button>
  );
}
