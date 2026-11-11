import { StoreFooter } from "@/components/storefront/store-footer";
import { MobileBottomNav } from "@/components/storefront/mobile-bottom-nav";
import { StoreHeaderStatic } from "@/components/storefront/store-header-static";
import { loadStoreShellData } from "@/server/storefront/nav";

/** Header/footer/menus load from Postgres — render at request time; ISR via unstable_cache inside loaders. */
export const dynamic = "force-dynamic";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { settings, headerLinks, footerGroups, navCategories } = await loadStoreShellData();
  const storeName = settings?.storeName ?? "فروشگاه";
  const categoryHref = navCategories[0]?.href ?? "/search";

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--page-bg)] pb-20 md:pb-0">
      <StoreHeaderStatic
        storeName={storeName}
        logoKey={settings?.logoKey}
        headerLinks={headerLinks}
        categories={navCategories}
      />
      {children}
      <StoreFooter settings={settings} groups={footerGroups} />
      <MobileBottomNav categoryHref={categoryHref} />
    </div>
  );
}
