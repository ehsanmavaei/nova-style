/** Section grouping for admin sidebar (hrefs must exist in ADMIN_NAV_LINKS). */
export const ADMIN_NAV_SECTIONS: {
  titleKey: string;
  hrefs: readonly string[];
}[] = [
  {
    titleKey: "admin.nav.section.overview",
    hrefs: ["/admin/dashboard"],
  },
  {
    titleKey: "admin.nav.section.catalog",
    hrefs: [
      "/admin/products",
      "/admin/categories",
      "/admin/brands",
      "/admin/attributes",
      "/admin/products/import",
    ],
  },
  {
    titleKey: "admin.nav.section.sales",
    hrefs: ["/admin/orders", "/admin/payments", "/admin/returns"],
  },
  {
    titleKey: "admin.nav.section.inventory",
    hrefs: ["/admin/inventory", "/admin/inventory/log"],
  },
  {
    titleKey: "admin.nav.section.content",
    hrefs: [
      "/admin/homepage",
      "/admin/banners",
      "/admin/menus",
      "/admin/reviews",
      "/admin/questions",
    ],
  },
  {
    titleKey: "admin.nav.section.reportsSettings",
    hrefs: [
      "/admin/reports",
      "/admin/activity",
      "/admin/staff",
      "/admin/settings/theme",
      "/admin/settings/localization",
      "/admin/webhooks",
    ],
  },
];
