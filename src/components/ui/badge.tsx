import type { ReactNode } from "react";

export function Badge({
  children,
  variant = "neutral",
}: {
  children: ReactNode;
  variant?: "neutral" | "primary" | "success" | "danger" | "warning";
}) {
  const styles = {
    neutral: "bg-gray-100 text-gray-800",
    primary: "bg-blue-50 text-blue-800",
    success: "bg-emerald-50 text-emerald-800",
    danger: "bg-red-50 text-red-800",
    warning: "bg-amber-50 text-amber-900",
  }[variant];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles}`}>
      {children}
    </span>
  );
}
