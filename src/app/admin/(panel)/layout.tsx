export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { AdminI18nGate } from "@/components/admin/admin-i18n-gate";
import { AdminShell } from "@/components/admin/layout/admin-shell";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { ToastProvider } from "@/components/ui/toast";
import { AdminStoreLocaleProvider } from "@/components/admin/admin-store-locale-provider";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/admin/login");
  }

  const links = await filterAdminNavLinks(staff.id, staff.role);

  return (
    <AdminI18nGate>
      <AdminPanelChrome links={links} staffName={staff.name} staffPhone={staff.phone}>
        {children}
      </AdminPanelChrome>
    </AdminI18nGate>
  );
}

async function AdminPanelChrome({
  links,
  staffName,
  staffPhone,
  children,
}: {
  links: Awaited<ReturnType<typeof filterAdminNavLinks>>;
  staffName: string | null;
  staffPhone: string;
  children: React.ReactNode;
}) {
  const [{ locale, messages }, storeLocale] = await Promise.all([
    loadAdminRequestI18n(),
    getAdminLocaleMode(),
  ]);

  return (
    <LocaleProvider locale={locale} messages={messages}>
      <AdminStoreLocaleProvider {...storeLocale}>
        <ToastProvider>
          <AdminShell
            links={links}
            staffName={staffName}
            staffPhone={staffPhone}
            locale={locale}
            bilingual={storeLocale.bilingual}
          >
            {children}
          </AdminShell>
        </ToastProvider>
      </AdminStoreLocaleProvider>
    </LocaleProvider>
  );
}
