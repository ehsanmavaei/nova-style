export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { AdminShell } from "@/components/admin/layout/admin-shell";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { ToastProvider } from "@/components/ui/toast";
import { getActiveLocale } from "@/lib/i18n";
import { bootstrapRequestI18n } from "@/lib/i18n/request-store";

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

  const { locale, messages } = await bootstrapRequestI18n();

  return (
    <LocaleProvider locale={locale} messages={messages}>
      <ToastProvider>
        <AdminShell
        links={links}
        staffName={staff.name}
        staffPhone={staff.phone}
        locale={getActiveLocale()}
      >
        {children}
      </AdminShell>
      </ToastProvider>
    </LocaleProvider>
  );
}
