export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { AdminI18nGate } from "@/components/admin/admin-i18n-gate";
import { AdminShell } from "@/components/admin/layout/admin-shell";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { ToastProvider } from "@/components/ui/toast";
import { getActiveLocale } from "@/lib/i18n";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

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
  const { locale, messages } = await loadAdminRequestI18n();

  return (
    <LocaleProvider locale={locale} messages={messages}>
      <ToastProvider>
        <AdminShell links={links} staffName={staffName} staffPhone={staffPhone} locale={getActiveLocale()}>
          {children}
        </AdminShell>
      </ToastProvider>
    </LocaleProvider>
  );
}
