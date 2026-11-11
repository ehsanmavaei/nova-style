"use client";

import type { ComponentProps, ReactNode } from "react";

export function Switch({
  label,
  ...props
}: ComponentProps<"input"> & { label?: ReactNode }) {
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3">
      <span className="relative inline-flex h-7 w-12 items-center">
        <input type="checkbox" role="switch" className="peer sr-only" {...props} />
        <span className="absolute inset-0 rounded-full bg-gray-200 transition peer-checked:bg-[var(--color-primary)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-primary)]" />
        <span className="absolute start-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:start-6" />
      </span>
      {label ? <span className="text-sm text-gray-800">{label}</span> : null}
    </label>
  );
}
