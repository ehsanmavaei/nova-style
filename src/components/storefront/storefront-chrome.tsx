import { headers } from "next/headers";
import { StoreFooter } from "@/components/storefront/store-footer";
import { MobileBottomNav } from "@/components/storefront/mobile-bottom-nav";
import { StoreHeaderStatic } from "@/components/storefront/store-header-static";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { getActiveLocale, t } from "@/lib/i18n";
import { loadStoreShellData } from "@/server/storefront/nav";
import { isShopLocale, type ShopLocale } from "@/i18n/config";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

function localeFromPathname(pathname: string): ShopLocale | null {
  const m = pathname.match(/^\/(fa|en)(\/|$)/);
  const loc = m?.[1];
  return isShopLocale(loc) ? loc : null;
}

async function resolveStorefrontLocale(): Promise<ShopLocale> {
  const h = await headers();
  const pathLocale = localeFromPathname(h.get("x-pathname") ?? "");
  const headerLocale = h.get("x-shop-locale");
  const locale = pathLocale ?? (isShopLocale(headerLocale) ? headerLocale : null) ?? "fa";
  bindRequestI18nFromParam(locale);
  return locale;
}

export async function StorefrontHeader() {
  const locale = await resolveStorefrontLocale();
  const { enabled } = await getLocaleModeSnapshot();
  const { settings, headerLinks, navCategories } = await loadStoreShellData(locale);
  const storeName = settings?.storeName ?? t("app.name");
  return (
    <StoreHeaderStatic
      storeName={storeName}
      logoKey={settings?.logoKey}
      headerLinks={headerLinks}
      categories={navCategories}
      locale={locale}
      bilingual={enabled.length > 1}
    />
  );
}

export async function StorefrontFooter() {
  const locale = await resolveStorefrontLocale();
  const { settings, footerGroups } = await loadStoreShellData(locale);
  return <StoreFooter settings={settings} groups={footerGroups} />;
}

export async function StorefrontMobileNav() {
  const locale = await resolveStorefrontLocale();
  const { navCategories } = await loadStoreShellData(locale);
  const categoryHref = navCategories[0]?.href ?? "/search";
  return <MobileBottomNav categoryHref={categoryHref} />;
}