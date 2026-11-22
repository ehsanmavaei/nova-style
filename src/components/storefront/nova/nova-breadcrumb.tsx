import { t } from "@/lib/i18n";
import { Link } from "@/i18n/navigation";

export type Crumb = { label: string; href?: string };

export function NovaBreadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label={t("store.aria.breadcrumb")} className="text-sm text-gray-500">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1">
            {i > 0 ? <span aria-hidden className="text-gray-300">/</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-[var(--color-primary)]">
                {item.label}
              </Link>
            ) : (
              <span className="text-gray-700">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
