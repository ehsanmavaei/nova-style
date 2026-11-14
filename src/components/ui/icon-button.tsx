import type { ComponentProps, ReactNode } from "react";

/** Icon-only control; pass `aria-label`. */
export function IconButton({
  children,
  className = "",
  ...props
}: ComponentProps<"button"> & { children: ReactNode }) {
  return (
    <button
      type="button"
      className={`btn-icon ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}