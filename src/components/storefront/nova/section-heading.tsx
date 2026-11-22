import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";

type Props = {
  title: string;
  icon?: ReactNode;
  viewAllHref?: string;
  viewAllLabel?: string;
  className?: string;
};

export function NovaSectionHeading({
  title,
  icon,
  viewAllHref,
  viewAllLabel = t("store.sections.viewAll"),
  className = "",
}: Props) {
  return (
    <div className={`flex w-full items-center gap-2 md:gap-3 ${className}`}>
      <div className="flex shrink-0 items-center gap-2 md:order-first">
        {icon ? <span className="text-[var(--color-primary)]">{icon}</span> : null}
        <h2 className="text-base font-semibold text-gray-900 md:text-lg">{title}</h2>
      </div>
      <span className="hidden h-px min-w-[2rem] flex-1 bg-gray-200 md:block" aria-hidden />
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className="ms-auto hidden shrink-0 items-center gap-1 whitespace-nowrap text-sm text-gray-600 transition hover:text-[var(--color-primary)] md:inline-flex"
        >
          {viewAllLabel}
          <span aria-hidden className="text-[var(--color-primary)] rtl:rotate-180">
            ‹
          </span>
        </Link>
      ) : null}
    </div>
  );
}

export function NovaSectionViewAllMobile({
  href,
  label = t("store.sections.viewAll"),
}: {
  href: string;
  label?: string;
}) {
  return (
    <div className="flex justify-center pt-2 md:hidden">
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-[var(--color-primary)]"
      >
        {label}
        <span aria-hidden className="text-[var(--color-primary)]">
          ‹
        </span>
      </Link>
    </div>
  );
}

export function NovaTitleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="2" y="2" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="10" y="2" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="2" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="10" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
