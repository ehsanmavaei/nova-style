export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminNavLinks } from "@/components/admin/admin-nav-links";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <AdminNavLinks staffId={staff.id} role={staff.role} />
          </div>
          <AdminLogoutButton />
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
