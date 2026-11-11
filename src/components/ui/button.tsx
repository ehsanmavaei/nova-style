import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius)] px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]";

const variants = {
  primary: "bg-[var(--color-primary)] text-white hover:opacity-95",
  secondary: "bg-white text-gray-900 ring-1 ring-gray-200 hover:bg-gray-50",
  ghost: "bg-transparent text-gray-900 hover:bg-gray-100",
} as const;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props} />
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
