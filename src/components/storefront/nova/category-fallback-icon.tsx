import type { ReactNode } from "react";
import { categoryLucideIcon } from "@/lib/catalog/category-icons";

const stroke = 1.35;

const SLUG_AUTO_ICONS: Record<string, ReactNode> = {
  tshirt: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M14 10h20l4 4v2l5 4v22H5V20l5-4v-2l4-4z" strokeLinejoin="round" />
      <path d="M19 10v8M29 10v8" />
      <path d="M10 18h28" strokeLinecap="round" />
      <circle cx="24" cy="28" r="3" />
    </svg>
  ),
  shirt: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M10 16l7-9h14l7 9v4l8 5v20H2V25l8-5v-4z" />
      <path d="M18 11v12M30 11v12" />
      <path d="M16 22h16" strokeLinecap="round" />
      <circle cx="24" cy="16" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="24" cy="20" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="24" cy="24" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  pants: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M14 8h20v9l-3 28h-6l-1-18-1 18h-6L14 17V8z" strokeLinejoin="round" />
      <path d="M14 14h20" />
    </svg>
  ),
  jacket: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M8 20l9-11h14l9 11v20H8V20z" />
      <path d="M24 9v31M18 22h12" strokeLinecap="round" />
      <path d="M20 9h8" strokeLinecap="round" />
    </svg>
  ),
  skirt: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M16 10h16v6c0 12-3.5 22-8 22s-8-10-8-22v-6z" />
      <path d="M14 10h20" strokeLinecap="round" />
    </svg>
  ),
  accessory: (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
      <path d="M9 14h10v22l-4 4H8V20l1-6z" strokeLinejoin="round" />
      <path d="M29 12h10v24l-4 4H28V18l1-6z" strokeLinejoin="round" />
      <path d="M12 18h4M32 16h4" strokeLinecap="round" />
    </svg>
  ),
};

const DEFAULT_ICON = (
  <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden>
    <rect x="8" y="8" width="32" height="32" rx="6" />
    <path d="M16 24h16" strokeLinecap="round" />
  </svg>
);

type Props = {
  slug: string;
  iconName: string | null;
  className?: string;
  /** Scales bundled SVG icons (Lucide uses `className` directly). */
  compact?: boolean;
};

export function CategoryFallbackIcon({ slug, iconName, className, compact }: Props) {
  const Lucide = categoryLucideIcon(iconName);
  const iconSize = className ?? (compact ? "h-9 w-9 md:h-10 md:w-10" : "h-11 w-11");
  if (Lucide) {
    return <Lucide className={iconSize} strokeWidth={1.35} aria-hidden />;
  }
  return (
    <span
      className={`flex items-center justify-center text-[var(--color-primary)] ${compact ? "[&_svg]:h-9 [&_svg]:w-9 md:[&_svg]:h-10 md:[&_svg]:w-10" : ""}`}
    >
      {SLUG_AUTO_ICONS[slug] ?? DEFAULT_ICON}
    </span>
  );
}