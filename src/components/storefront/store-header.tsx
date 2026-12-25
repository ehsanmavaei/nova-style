"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import dynamic from "next/dynamic";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

const CartDrawerTrigger = dynamic(
  () => import("@/components/storefront/cart-drawer").then((m) => m.CartDrawerTrigger),
  { ssr: false, loading: () => <span className="inline-block h-10 w-10 shrink-0" aria-hidden /> },
);

type Props = {
  storeName: string;
  headerLinks: StoreHeaderLink[];
  categories: StoreNavCategory[];
};

export function StoreHeader({ storeName, headerLinks, categories }: Props) {
  const { t } = useShopI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);

  const categoryLinks = categories.length ? categories : [{ name: t("store.nav.categories"), slug: "", href: "/search" }];

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          className="rounded-md border border-gray-200 px-2 py-1 text-sm lg:hidden"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {t("store.nav.menu")}
        </button>
        <Link href="/" className="text-lg font-bold text-gray-900">
          {storeName}
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-4 lg:flex">
          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              className="text-sm font-medium text-gray-800"
              aria-expanded={megaOpen}
            >
              {t("store.nav.categories")}
            </button>
            {megaOpen && (
              <div className="absolute start-0 top-full z-50 mt-2 w-72 rounded-[var(--radius)] border border-gray-100 bg-white p-3 shadow-lg">
                <ul className="grid gap-1">
                  {categoryLinks.map((c) => (
                    <li key={c.slug || c.href}>
                      <Link className="block rounded px-2 py-1 text-sm hover:bg-gray-50" href={c.href}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {headerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm text-gray-700 hover:text-[var(--color-primary)]">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <CartDrawerTrigger />
          <Link
            href="/search"
            className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:border-[var(--color-primary)]"
          >
            {t("store.nav.search")}
          </Link>
        </div>
      </div>
      {menuOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            aria-label={t("store.nav.closeMenu")}
            onClick={() => setMenuOpen(false)}
          />
          <div className="fixed inset-y-0 end-0 z-50 flex w-80 max-w-[88vw] flex-col border-s border-gray-100 bg-white shadow-xl lg:hidden">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <span className="font-semibold">{t("store.nav.menu")}</span>
              <button type="button" className="text-sm text-gray-600" onClick={() => setMenuOpen(false)}>
                {t("store.nav.closeMenu")}
              </button>
            </div>
            <div className="overflow-y-auto p-4">
          <p className="mb-2 text-xs font-medium text-gray-500">{t("store.nav.categories")}</p>
          <ul className="mb-3 space-y-2">
            {categoryLinks.map((c) => (
              <li key={c.slug || c.href}>
                <Link href={c.href} className="text-sm text-gray-800" onClick={() => setMenuOpen(false)}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          {headerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block py-1 text-sm text-gray-700"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
