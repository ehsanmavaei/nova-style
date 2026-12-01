"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ShopLocale } from "@/i18n/config";
import type { LocaleMode } from "@/lib/i18n/locale-mode";

export type AdminLocaleModeSnapshot = {
  mode: LocaleMode;
  contentLocale: ShopLocale;
  bilingual: boolean;
  enabled: readonly ShopLocale[];
};

const AdminStoreLocaleContext = createContext<AdminLocaleModeSnapshot | null>(null);

type Props = AdminLocaleModeSnapshot & { children: ReactNode };

export function AdminStoreLocaleProvider({
  mode,
  contentLocale,
  bilingual,
  enabled,
  children,
}: Props) {
  return (
    <AdminStoreLocaleContext.Provider value={{ mode, contentLocale, bilingual, enabled }}>
      {children}
    </AdminStoreLocaleContext.Provider>
  );
}

export function useAdminStoreLocale(): AdminLocaleModeSnapshot {
  const ctx = useContext(AdminStoreLocaleContext);
  if (!ctx) {
    throw new Error("useAdminStoreLocale must be used within AdminStoreLocaleProvider");
  }
  return ctx;
}

export function useAdminContentLocale(): ShopLocale {
  return useAdminStoreLocale().contentLocale;
}

export function useAdminBilingual(): boolean {
  return useAdminStoreLocale().bilingual;
}