import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-[var(--radius)] bg-white p-4 shadow-sm ring-1 ring-gray-100 ${className}`}
      {...props}
    />
  );
}
