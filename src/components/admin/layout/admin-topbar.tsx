"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { AdminBreadcrumbs } from "./admin-breadcrumbs";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import type { ShopLocale } from "@/i18n/config";
import { AdminUserMenu } from "./admin-user-menu";
import { useShopI18n } from "@/hooks/use-shop-i18n";

type Props = {
  staffName: string | null;
  staffPhone: string;
  pageTitle: string;
  locale: ShopLocale;
  bilingual?: boolean;
  onOpenMobileNav: () => void;
  showInventorySearch?: boolean;
};

export function AdminTopbar({
  staffName,
  staffPhone,
  pageTitle,
  locale,
  bilingual = true,
  onOpenMobileNav,
  showInventorySearch = false,
}: Props) {
  const { t } = useShopI18n();
  const router = useRouter();
  const [q, setQ] = useState("");

  return (
    <header role="banner" className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur-md">
      <div className="flex flex-col gap-3 px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] lg:hidden"
            onClick={onOpenMobileNav}
            aria-label={t("admin.shell.openMenu")}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold text-gray-900 md:text-xl">{pageTitle}</h1>
            <AdminBreadcrumbs />
          </div>
          {showInventorySearch ? (
            <form
              className="order-last flex w-full min-w-[12rem] flex-1 items-center gap-2 sm:order-none sm:max-w-xs lg:max-w-sm"
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = q.trim();
                if (!trimmed) return;
                router.push(`/admin/inventory?q=${encodeURIComponent(trimmed)}`);
              }}
            >
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("admin.shell.searchPlaceholder")}
                  className="ps-9"
                  aria-label={t("admin.shell.searchPlaceholder")}
                />
              </div>
            </form>
          ) : null}
          {bilingual ? <LanguageSwitcher current={locale} compact variant="admin" /> : null}
          <AdminUserMenu name={staffName} phone={staffPhone} />
        </div>
      </div>
    </header>
  );
}
