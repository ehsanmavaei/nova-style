export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { AdminShell } from "@/components/admin/layout/admin-shell";
import { ToastProvider } from "@/components/ui/toast";
import { getActiveLocale } from "@/lib/i18n";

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

  const locale = getActiveLocale();

  return (
    <ToastProvider>
      <AdminShell
        links={links}
        staffName={staff.name}
        staffPhone={staff.phone}
        locale={locale}
      >
        {children}
      </AdminShell>
    </ToastProvider>
  );
}
