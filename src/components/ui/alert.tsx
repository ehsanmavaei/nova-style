import type { ReactNode } from "react";

export function Alert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "info" | "success" | "error";
}) {
  const border = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
  }[variant];
  return (
    <div role="alert" className={`rounded-[var(--radius)] border px-4 py-3 text-sm ${border}`}>
      {children}
    </div>
  );
}
