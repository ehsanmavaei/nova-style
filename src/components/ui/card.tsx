import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100/80 ${className}`}
      {...props}
    />
  );
}
