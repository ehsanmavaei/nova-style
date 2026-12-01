import type { StaffRole } from "@prisma/client";
import { staffHasPermission } from "@/server/rbac/guard";
import type { PermissionKey } from "@/server/rbac/permissions";

export type AdminNavLink = {
  href: string;
  labelKey: string;
  permission: PermissionKey;
};

export const ADMIN_NAV_LINKS: AdminNavLink[] = [
  { href: "/admin/dashboard", labelKey: "admin.nav.dashboard", permission: "orders.read" },
  { href: "/admin/products", labelKey: "admin.nav.products", permission: "products.read" },
  { href: "/admin/categories", labelKey: "admin.nav.categories", permission: "categories.write" },
  { href: "/admin/brands", labelKey: "admin.nav.brands", permission: "brands.write" },
  { href: "/admin/attributes", labelKey: "admin.nav.attributes", permission: "attributes.write" },
  { href: "/admin/tags", labelKey: "admin.nav.tags", permission: "attributes.write" },
  { href: "/admin/products/import", labelKey: "admin.nav.importCsv", permission: "products.import" },
  { href: "/admin/orders", labelKey: "admin.nav.orders", permission: "orders.read" },
  { href: "/admin/payments", labelKey: "admin.nav.payments", permission: "payments.read" },
  { href: "/admin/returns", labelKey: "admin.nav.returns", permission: "returns.manage" },
  { href: "/admin/inventory", labelKey: "admin.nav.inventory", permission: "inventory.read" },
  { href: "/admin/inventory/log", labelKey: "admin.nav.inventoryLog", permission: "inventory.read" },
  { href: "/admin/reviews", labelKey: "admin.nav.reviews", permission: "reviews.moderate" },
  { href: "/admin/questions", labelKey: "admin.nav.questions", permission: "content.manage" },
  { href: "/admin/banners", labelKey: "admin.nav.banners", permission: "content.manage" },
  { href: "/admin/menus", labelKey: "admin.nav.menus", permission: "content.manage" },
  { href: "/admin/homepage", labelKey: "admin.nav.homepage", permission: "content.manage" },
  { href: "/admin/pages", labelKey: "admin.nav.pages", permission: "content.manage" },
  { href: "/admin/faq", labelKey: "admin.nav.faq", permission: "content.manage" },
  { href: "/admin/discounts", labelKey: "admin.nav.discounts", permission: "discounts.manage" },
  { href: "/admin/shipping", labelKey: "admin.nav.shipping", permission: "shipping.manage" },
  { href: "/admin/reports", labelKey: "admin.nav.reports", permission: "reports.read" },
  { href: "/admin/activity", labelKey: "admin.nav.activity", permission: "activity.read" },
  { href: "/admin/staff", labelKey: "admin.nav.staff", permission: "staff.manage" },
  { href: "/admin/webhooks", labelKey: "admin.nav.webhooks", permission: "integrations.manage" },
  { href: "/admin/settings/theme", labelKey: "admin.nav.settingsTheme", permission: "settings.manage" },
  {
    href: "/admin/settings/localization",
    labelKey: "admin.nav.settingsLocalization",
    permission: "settings.manage",
  },
  {
    href: "/admin/settings/sms",
    labelKey: "admin.nav.settingsSms",
    permission: "settings.manage",
  },
];

export async function filterAdminNavLinks(
  staffId: string,
  role: StaffRole,
): Promise<AdminNavLink[]> {
  const out: AdminNavLink[] = [];
  for (const link of ADMIN_NAV_LINKS) {
    if (await staffHasPermission(staffId, role, link.permission)) {
      out.push(link);
    }
  }
  return out;
}
