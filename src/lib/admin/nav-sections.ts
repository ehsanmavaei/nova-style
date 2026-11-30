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
      "/admin/tags",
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
      "/admin/pages",
      "/admin/faq",
    ],
  },
  {
    titleKey: "admin.nav.section.reportsSettings",
    hrefs: [
      "/admin/discounts",
      "/admin/shipping",
      "/admin/reports",
      "/admin/activity",
      "/admin/staff",
      "/admin/settings/theme",
      "/admin/settings/localization",
      "/admin/webhooks",
    ],
  },
];
