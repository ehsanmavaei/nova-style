"use client";

import { Loader2 } from "lucide-react";
import { t } from "@/lib/i18n";

type Props = {
  loading: boolean;
  children: React.ReactNode;
  className?: string;
};

/** Keeps prior content visible but dimmed while a client refetch runs. */
export function StaleWhileLoading({ loading, children, className = "" }: Props) {
  return (
    <div className={`relative ${className}`}>
      <div
        className={loading ? "pointer-events-none opacity-50 transition-opacity duration-150" : undefined}
        aria-busy={loading || undefined}
      >
        {children}
      </div>
      {loading ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center"
          role="status"
        >
          <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary)]" aria-hidden />
          <span className="sr-only">{t("errors.loading")}</span>
        </div>
      ) : null}
    </div>
  );
}