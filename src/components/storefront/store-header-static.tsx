import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { t } from "@/lib/i18n";
import { StoreHeaderLazyCart, StoreHeaderLazyMenu } from "@/components/storefront/store-header-lazy-chrome";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";
import { mediaUrlFromKey } from "@/lib/media";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import type { ShopLocale } from "@/i18n/config";
import { StoreSearchForm } from "@/components/storefront/store-search-form";

type Props = {
  storeName: string;
  logoKey?: string | null;
  headerLinks: StoreHeaderLink[];
  categories: StoreNavCategory[];
  locale: ShopLocale;
  bilingual?: boolean;
};

export function StoreHeaderStatic({
  storeName,
  logoKey,
  headerLinks,
  categories,
  locale,
  bilingual = true,
}: Props) {
  const categoryLinks = categories.length
    ? categories
    : [{ name: t("store.nav.categories"), slug: "", href: "/search" }];

  const wordmark = storeName.includes("Nova") ? "NOVASTYLE" : storeName;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-[var(--page-bg)]">
      <div className="mx-auto max-w-[1320px] px-4 py-3 md:px-8">
        <div className="grid grid-cols-3 items-center gap-2 md:flex md:gap-6">
          <div className="flex items-center justify-start gap-2 md:min-w-[140px]">
            <StoreHeaderLazyMenu headerLinks={headerLinks} categoryLinks={categoryLinks} />
          </div>
          <Link href="/" className="flex justify-center md:order-first md:justify-start">
            {logoKey ? (
              <Image
                src={mediaUrlFromKey(logoKey)}
                alt={storeName}
                width={120}
                height={36}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <span className="text-lg font-bold tracking-wide text-[var(--color-primary)] md:text-xl">{wordmark}</span>
            )}
          </Link>
          <div className="flex items-center justify-end gap-2 md:flex-1 md:justify-end lg:gap-3">
            <div className="hidden flex-1 md:block md:max-w-xl lg:max-w-2xl">
              <StoreSearchForm className="w-full" />
            </div>
            <div className="hidden items-center gap-3 lg:flex">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 px-4 py-2.5 text-sm text-gray-800 hover:border-[var(--color-primary)]"
              >
                <UserIcon />
                {t("store.aria.loginRegister")}
              </Link>
              <span className="h-6 w-px bg-gray-200" aria-hidden />
              <StoreHeaderLazyCart variant="icon" />
            </div>
          </div>
          <div className="col-start-3 row-start-1 flex items-center justify-end gap-1">
            {bilingual ? <LanguageSwitcher current={locale} compact variant="storefront" /> : null}
            <StoreHeaderLazyCart variant="icon" />
            <Link href="/login" className="flex h-10 w-10 items-center justify-center text-gray-700" aria-label={t("store.aria.login")}>
              <UserIcon />
            </Link>
          </div>
        </div>
        <div className="mt-2 md:hidden">
          <StoreSearchForm />
        </div>
      </div>
      <nav className="hidden border-t border-gray-100 bg-[var(--surface-muted)] lg:block" aria-label={t("store.aria.mainNav")}>
        <div className="mx-auto flex max-w-[1320px] items-center justify-center gap-8 px-8 py-3 text-sm text-gray-800">
          <div className="group relative">
            <span className="flex cursor-default items-center gap-1 font-medium">
              {t("store.aria.productCategoriesNav")}
              <span aria-hidden className="text-xs text-gray-500">
                ▾
              </span>
            </span>
            <div className="invisible absolute start-0 top-full z-50 mt-2 w-[min(90vw,720px)] rounded-2xl border border-gray-100 bg-white p-5 opacity-0 shadow-sm transition group-hover:visible group-hover:opacity-100">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {categoryLinks.map((c) => (
                  <Link key={c.slug || c.href} href={c.href} className="rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          {headerLinks.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-[var(--color-primary)]">
                {link.label}
              </Link>
            ))}
        </div>
      </nav>
    </header>
  );
}

function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 20c0-4 3-7 7-7s7 3 7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
