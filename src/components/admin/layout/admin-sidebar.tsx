"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { ADMIN_NAV_SECTIONS } from "@/lib/admin/nav-sections";
import type { AdminNavLink } from "@/server/rbac/admin-nav";
import type { MessageKey } from "@/lib/i18n";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { AdminNavIcon } from "./admin-nav-icons";

const EXPANDED_W = 260;
const COLLAPSED_W = 72;

type Props = {
  links: AdminNavLink[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
};

function isActive(pathname: string, href: string) {
  if (href === "/admin/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function adminSidebarWidth(collapsed: boolean) {
  return collapsed ? COLLAPSED_W : EXPANDED_W;
}

export function AdminSidebar({
  links,
  collapsed,
  onToggleCollapsed,
  mobile = false,
  onNavigate,
}: Props) {
  const { t } = useShopI18n();
  const pathname = usePathname();
  const allowed = new Set(links.map((l) => l.href));
  const linkByHref = new Map(links.map((l) => [l.href, l]));

  return (
    <aside
      className={`flex h-full flex-col border-gray-200 bg-white ${
        mobile ? "w-full max-w-[280px] border-e" : "border-e shadow-sm"
      }`}
      style={mobile ? undefined : { width: collapsed ? COLLAPSED_W : EXPANDED_W }}
      aria-label={t("admin.shell.sidebarLabel")}
    >
      <div
        className={`flex h-14 shrink-0 items-center border-b border-gray-100 px-3 ${
          collapsed && !mobile ? "justify-center" : "justify-between gap-2"
        }`}
      >
        {(!collapsed || mobile) && (
          <span className="truncate text-sm font-bold text-gray-900">{t("admin.shell.brand")}</span>
        )}
        {!mobile ? (
          <button
            type="button"
            className="btn-icon"
            onClick={onToggleCollapsed}
            aria-label={
              collapsed ? t("admin.shell.expandSidebar") : t("admin.shell.collapseSidebar")
            }
          >
            {collapsed ? (
              <PanelRightOpen className="h-5 w-5" aria-hidden />
            ) : (
              <PanelRightClose className="h-5 w-5" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto p-2">
        {ADMIN_NAV_SECTIONS.map((section) => {
          const sectionLinks = section.hrefs
            .filter((href) => allowed.has(href))
            .map((href) => linkByHref.get(href)!)
            .filter(Boolean);
          if (!sectionLinks.length) return null;
          return (
            <div key={section.titleKey} className="space-y-1">
              {(!collapsed || mobile) && (
                <p className="px-2 pb-1 text-xs font-semibold text-gray-500">
                  {t(section.titleKey as MessageKey)}
                </p>
              )}
              <ul className="space-y-0.5">
                {sectionLinks.map((link) => {
                  const active = isActive(pathname, link.href);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={onNavigate}
                        title={
                          collapsed && !mobile
                            ? t(link.labelKey as MessageKey)
                            : undefined
                        }
                        className={`nav-link flex items-center gap-3 ${
                          active
                            ? "border-e-2 border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                            : "border-e-2 border-transparent text-gray-700 hover:bg-gray-50 active:bg-gray-100"
                        } ${collapsed && !mobile ? "justify-center" : ""}`}
                      >
                        <AdminNavIcon href={link.href} className="h-5 w-5 shrink-0" />
                        {(!collapsed || mobile) && (
                          <span className="truncate">
                            {t(link.labelKey as MessageKey)}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
