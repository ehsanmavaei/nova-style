import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { t } from "@/lib/i18n";

const base =
  "inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:active:scale-100";

const variants = {
  primary:
    "bg-[var(--color-primary)] text-white shadow-sm hover:brightness-95 active:brightness-90",
  secondary:
    "bg-white text-gray-900 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 active:bg-gray-100",
  ghost: "bg-transparent text-gray-900 hover:bg-gray-100 active:bg-gray-200/80",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800",
} as const;

export function Button({
  variant = "primary",
  className = "",
  loading = false,
  disabled,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants; loading?: boolean }) {
  const isDisabled = disabled || loading;
  return (
    <button
      className={`${base} ${variants[variant]} ${className}`}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
          <span className="sr-only">{t("errors.loading")}</span>
        </>
      ) : null}
      {children as ReactNode}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}