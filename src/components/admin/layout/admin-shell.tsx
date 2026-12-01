"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Drawer } from "@/components/ui/drawer";
import type { ShopLocale } from "@/i18n/config";
import type { AdminNavLink } from "@/server/rbac/admin-nav";
import type { MessageKey } from "@/lib/i18n";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { AdminSidebar, adminSidebarWidth } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";

const TITLE_BY_HREF: Record<string, MessageKey> = {
  "/admin/dashboard": "admin.dashboard.title",
  "/admin/products": "catalog.products.title",
  "/admin/categories": "catalog.categories.title",
  "/admin/brands": "catalog.brands.title",
  "/admin/attributes": "catalog.attributes.title",
  "/admin/tags": "admin.tags.title",
  "/admin/products/import": "admin.nav.importCsv",
  "/admin/orders": "admin.orders.title",
  "/admin/payments": "admin.payments.title",
  "/admin/returns": "admin.returns.title",
  "/admin/inventory": "inventory.title",
  "/admin/inventory/log": "inventory.logTitle",
  "/admin/reviews": "admin.content.reviews.title",
  "/admin/questions": "admin.content.questions.title",
  "/admin/banners": "admin.content.banners.title",
  "/admin/menus": "admin.content.menus.title",
  "/admin/homepage": "admin.content.homepage.title",
  "/admin/pages": "admin.pages.title",
  "/admin/faq": "admin.faq.title",
  "/admin/discounts": "admin.discounts.title",
  "/admin/shipping": "admin.shipping.title",
  "/admin/reports": "admin.reports.title",
  "/admin/activity": "admin.activity.title",
  "/admin/staff": "admin.staff.title",
  "/admin/settings/theme": "admin.nav.settingsTheme",
  "/admin/settings/localization": "admin.localization.title",
  "/admin/webhooks": "admin.webhooks.title",
  "/admin/orders/manual": "admin.orders.manualTitle",
};

function resolvePageTitle(pathname: string, tr: (key: string) => string): string {
  const sorted = Object.keys(TITLE_BY_HREF).sort((a, b) => b.length - a.length);
  for (const href of sorted) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      return tr(TITLE_BY_HREF[href]!);
    }
  }
  return tr("admin.shell.defaultTitle");
}

type Props = {
  links: AdminNavLink[];
  staffName: string | null;
  staffPhone: string;
  locale: ShopLocale;
  bilingual?: boolean;
  children: React.ReactNode;
};

export function AdminShell({ links, staffName, staffPhone, locale, bilingual = true, children }: Props) {
  const { t } = useShopI18n();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pageTitle = useMemo(() => resolvePageTitle(pathname, t), [pathname, t]);
  const showInventorySearch =
    pathname === "/admin/inventory" || pathname.startsWith("/admin/inventory/");
  const marginEnd = adminSidebarWidth(collapsed);

  return (
    <div className="min-h-dvh bg-neutral-100/80">
      <div
        className="fixed inset-y-0 start-0 z-40 hidden lg:block"
        style={{ width: marginEnd }}
      >
        <AdminSidebar
          links={links}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((c) => !c)}
        />
      </div>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={t("admin.shell.brand")}
        side="start"
        closeLabel={t("store.nav.closeMenu")}
      >
        <AdminSidebar
          links={links}
          collapsed={false}
          onToggleCollapsed={() => {}}
          mobile
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>

      <div
        className="flex min-h-dvh flex-col transition-[margin] duration-200 max-lg:!ms-0"
        style={{ marginInlineStart: marginEnd }}
      >
        <AdminTopbar
          staffName={staffName}
          staffPhone={staffPhone}
          pageTitle={pageTitle}
          locale={locale}
          bilingual={bilingual}
          onOpenMobileNav={() => setMobileOpen(true)}
          showInventorySearch={showInventorySearch}
        />
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
