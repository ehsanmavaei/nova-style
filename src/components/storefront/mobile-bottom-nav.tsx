import { Link } from "@/i18n/navigation";
import { t } from "@/lib/i18n";

export function MobileBottomNav({ categoryHref }: { categoryHref: string }) {
  const items = [
    { href: "/", label: t("store.bottom.home") },
    { href: "/search", label: t("store.bottom.search") },
    { href: categoryHref, label: t("store.bottom.categories") },
    { href: "/account", label: t("store.bottom.account") },
  ];
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur md:hidden"
      aria-label={t("store.bottom.label")}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="flex flex-col items-center px-2 py-2 text-xs text-gray-700">
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
