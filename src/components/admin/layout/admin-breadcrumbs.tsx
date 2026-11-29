"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/breadcrumb";
import type { MessageKey } from "@/lib/i18n";
import { useShopI18n } from "@/hooks/use-shop-i18n";

const SEGMENT_LABEL_KEYS: Record<string, MessageKey> = {
  admin: "admin.shell.breadcrumbAdmin",
  dashboard: "admin.nav.dashboard",
  products: "admin.nav.products",
  categories: "admin.nav.categories",
  brands: "admin.nav.brands",
  attributes: "admin.nav.attributes",
  import: "admin.nav.importCsv",
  orders: "admin.nav.orders",
  manual: "admin.orders.manual",
  payments: "admin.nav.payments",
  returns: "admin.nav.returns",
  inventory: "admin.nav.inventory",
  log: "admin.nav.inventoryLog",
  reviews: "admin.nav.reviews",
  questions: "admin.nav.questions",
  banners: "admin.nav.banners",
  menus: "admin.nav.menus",
  homepage: "admin.nav.homepage",
  reports: "admin.nav.reports",
  activity: "admin.nav.activity",
  staff: "admin.nav.staff",
  settings: "admin.nav.settingsTheme",
  theme: "admin.nav.settingsTheme",
  localization: "admin.localization.title",
  webhooks: "admin.nav.webhooks",
  new: "catalog.products.new",
  invoice: "admin.orders.invoiceA4",
  packing: "admin.orders.packing",
};

export function AdminBreadcrumbs() {
  const { t } = useShopI18n();
  const pathname = usePathname();
  const items = useMemo((): BreadcrumbItem[] => {
    function labelForSegment(segment: string, prev?: string): string {
      if (segment === "import" && prev === "products") {
        return t("admin.nav.importCsv");
      }
      if (segment === "theme" && prev === "settings") {
        return t("admin.nav.settingsTheme");
      }
      if (segment === "localization" && prev === "settings") {
        return t("admin.localization.title");
      }
      if (segment === "log" && prev === "inventory") {
        return t("admin.nav.inventoryLog");
      }
      const key = SEGMENT_LABEL_KEYS[segment];
      if (key) return t(key);
      if (/^[a-f0-9-]{20,}$/i.test(segment)) {
        return t("admin.shell.detailCrumb");
      }
      return segment;
    }

    const parts = pathname.split("/").filter(Boolean);
    if (!parts.length || parts[0] !== "admin") {
      return [];
    }
    const crumbs: BreadcrumbItem[] = [];
    let acc = "";
    for (let i = 0; i < parts.length; i++) {
      const segment = parts[i]!;
      acc += `/${segment}`;
      const isLast = i === parts.length - 1;
      crumbs.push({
        label: labelForSegment(segment, parts[i - 1]),
        href: isLast ? undefined : acc,
      });
    }
    return crumbs;
  }, [pathname, t]);

  if (items.length <= 1) return null;
  return <Breadcrumb items={items} />;
}
