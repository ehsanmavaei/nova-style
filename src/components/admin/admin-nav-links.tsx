import Link from "next/link";
import type { StaffRole } from "@prisma/client";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { t } from "@/lib/i18n";

export async function AdminNavLinks({ staffId, role }: { staffId: string; role: StaffRole }) {
  const links = await filterAdminNavLinks(staffId, role);
  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          className="text-gray-900 hover:text-[var(--color-primary)]"
          href={link.href}
        >
          {t(link.labelKey as Parameters<typeof t>[0])}
        </Link>
      ))}
    </>
  );
}
