import type { ComponentProps, ReactNode } from "react";

export function Checkbox({
  className = "",
  children,
  ...props
}: ComponentProps<"input"> & { children?: ReactNode }) {
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        className={`h-5 w-5 rounded border-gray-300 text-[var(--color-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${className}`}
        {...props}
      />
      {children ? <span className="text-sm text-gray-800">{children}</span> : null}
    </label>
  );
}
