"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, User } from "lucide-react";


type Props = {
  name: string | null;
  phone: string;
};

export function AdminUserMenu({ name, phone }: Props) {
  const { t } = useShopI18n();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const displayName = name?.trim() || phone;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="flex max-w-[220px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
          <User className="h-4 w-4" aria-hidden />
        </span>
        <span className="hidden min-w-0 truncate text-start sm:inline">{displayName}</span>
        <ChevronDown className="hidden h-4 w-4 shrink-0 text-gray-500 sm:block" aria-hidden />
      </button>
      {open ? (
        <div
          className="absolute start-0 top-full z-50 mt-2 min-w-[12rem] rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
          role="menu"
        >
          <button
            type="button"
            role="menuitem"
            className="menu-item py-2.5"
            onClick={async () => {
              setOpen(false);
              await fetch("/api/admin/auth/logout", { method: "POST" });
              window.location.href = "/admin/login";
            }}
          >
            <LogOut className="h-4 w-4 text-gray-500" aria-hidden />
            {t("auth.staff.logout")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
