import { StoreFooter } from "@/components/storefront/store-footer";
import { MobileBottomNav } from "@/components/storefront/mobile-bottom-nav";
import { StoreHeaderStatic } from "@/components/storefront/store-header-static";
import { loadStoreShellData } from "@/server/storefront/nav";

export async function StorefrontHeader() {
  const { settings, headerLinks, navCategories } = await loadStoreShellData();
  const storeName = settings?.storeName ?? "فروشگاه";
  return (
    <StoreHeaderStatic
      storeName={storeName}
      logoKey={settings?.logoKey}
      headerLinks={headerLinks}
      categories={navCategories}
    />
  );
}

export async function StorefrontFooter() {
  const { settings, footerGroups } = await loadStoreShellData();
  return <StoreFooter settings={settings} groups={footerGroups} />;
}

export async function StorefrontMobileNav() {
  const { navCategories } = await loadStoreShellData();
  const categoryHref = navCategories[0]?.href ?? "/search";
  return <MobileBottomNav categoryHref={categoryHref} />;
}