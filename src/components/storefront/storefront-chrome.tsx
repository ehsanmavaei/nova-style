import { headers } from "next/headers";
import { StoreFooter } from "@/components/storefront/store-footer";
import { MobileBottomNav } from "@/components/storefront/mobile-bottom-nav";
import { StoreHeaderStatic } from "@/components/storefront/store-header-static";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { getActiveLocale, t } from "@/lib/i18n";
import { loadStoreShellData } from "@/server/storefront/nav";

async function bindLocaleFromMiddlewareHeader() {
  const h = await headers();
  bindRequestI18nFromParam(h.get("x-shop-locale") ?? undefined);
}

export async function StorefrontHeader() {
  await bindLocaleFromMiddlewareHeader();
  const locale = getActiveLocale();
  const { settings, headerLinks, navCategories } = await loadStoreShellData(locale);
  const storeName = settings?.storeName ?? t("app.name");
  return (
    <StoreHeaderStatic
      storeName={storeName}
      logoKey={settings?.logoKey}
      headerLinks={headerLinks}
      categories={navCategories}
      locale={getActiveLocale()}
    />
  );
}

export async function StorefrontFooter() {
  await bindLocaleFromMiddlewareHeader();
  const { settings, footerGroups } = await loadStoreShellData(getActiveLocale());
  return <StoreFooter settings={settings} groups={footerGroups} />;
}

export async function StorefrontMobileNav() {
  await bindLocaleFromMiddlewareHeader();
  const { navCategories } = await loadStoreShellData(getActiveLocale());
  const categoryHref = navCategories[0]?.href ?? "/search";
  return <MobileBottomNav categoryHref={categoryHref} />;
}