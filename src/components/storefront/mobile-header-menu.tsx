"use client";

import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

type Props = {
  headerLinks: StoreHeaderLink[];
  categoryLinks: StoreNavCategory[];
  startOpen?: boolean;
};

export function MobileHeaderMenu({ headerLinks, categoryLinks, startOpen = false }: Props) {
  const [menuOpen, setMenuOpen] = useState(startOpen);
  const { t } = useShopI18n();

  return (
    <>
      <button
        type="button"
        data-testid="mobile-menu-toggle"
        className="rounded-md border border-gray-200 px-2 py-1 text-sm lg:hidden"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {t("store.nav.menu")}
      </button>
      {menuOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            aria-label={t("store.nav.closeMenu")}
            onClick={() => setMenuOpen(false)}
          />
          <div
            data-testid="mobile-menu-panel"
            className="fixed inset-y-0 end-0 z-50 flex w-80 max-w-[88vw] flex-col border-s border-gray-100 bg-white shadow-xl lg:hidden"
          >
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
    </>
  );
}
