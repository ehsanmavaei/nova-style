import Link from "next/link";
import type { ReactNode } from "react";

const stroke = 1.35;
const color = "currentColor";

const ICONS: { slug: string; label: string; icon: ReactNode }[] = [
  {
    slug: "tshirt",
    label: "تی‌شرت",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M14 10h20l4 4v2l5 4v22H5V20l5-4v-2l4-4z" strokeLinejoin="round" />
        <path d="M19 10v8M29 10v8" />
        <path d="M10 18h28" strokeLinecap="round" />
        <circle cx="24" cy="28" r="3" />
      </svg>
    ),
  },
  {
    slug: "shirt",
    label: "پیراهن",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M10 16l7-9h14l7 9v4l8 5v20H2V25l8-5v-4z" />
        <path d="M18 11v12M30 11v12" />
        <path d="M16 22h16" strokeLinecap="round" />
        <circle cx="24" cy="16" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="24" cy="20" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="24" cy="24" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    slug: "pants",
    label: "شلوار",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M14 8h20v9l-3 28h-6l-1-18-1 18h-6L14 17V8z" strokeLinejoin="round" />
        <path d="M14 14h20" />
      </svg>
    ),
  },
  {
    slug: "jacket",
    label: "کاپشن",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M8 20l9-11h14l9 11v20H8V20z" />
        <path d="M24 9v31M18 22h12" strokeLinecap="round" />
        <path d="M20 9h8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    slug: "skirt",
    label: "دامن",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M16 10h16v6c0 12-3.5 22-8 22s-8-10-8-22v-6z" />
        <path d="M14 10h20" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    slug: "accessory",
    label: "اکسسوری",
    icon: (
      <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke={color} strokeWidth={stroke} aria-hidden>
        <path d="M9 14h10v22l-4 4H8V20l1-6z" strokeLinejoin="round" />
        <path d="M29 12h10v24l-4 4H28V18l1-6z" strokeLinejoin="round" />
        <path d="M12 18h4M32 16h4" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function NovaCategoryIconStrip() {
  return (
    <section className="rounded-3xl bg-[var(--surface-muted)] px-3 py-5 md:px-8 md:py-7">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-4">
        {ICONS.map((item, i) => (
          <Link
            key={item.slug}
            href={`/c/${item.slug}`}
            className={`flex min-h-[108px] flex-col items-center justify-center gap-2 rounded-2xl bg-white px-2 py-4 text-center text-[var(--color-primary)] transition hover:ring-1 hover:ring-gray-200 sm:min-h-[124px] ${i >= 4 ? "hidden sm:flex" : "flex"}`}
          >
            {item.icon}
            <span className="text-xs text-gray-800 md:text-sm">{item.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
