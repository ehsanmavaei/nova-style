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
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius)] text-gray-700 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
