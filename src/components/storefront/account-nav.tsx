import { Link } from "@/i18n/navigation";
import { t } from "@/lib/i18n";

const links = [
  { href: "/account", labelKey: "account.nav.profile" },
  { href: "/account/orders", labelKey: "account.nav.orders" },
  { href: "/account/addresses", labelKey: "account.nav.addresses" },
  { href: "/account/wishlist", labelKey: "account.nav.wishlist" },
  { href: "/account/reviews", labelKey: "account.nav.reviews" },
  { href: "/account/returns", labelKey: "account.nav.returns" },
] as const;

export function AccountNav({ active }: { active?: string }) {
  return (
    <nav className="flex flex-wrap gap-2 text-sm" aria-label={t("account.title")}>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`rounded-xl border px-3 py-1.5 ${
            active === l.href
              ? "border-[var(--color-primary)] bg-[var(--surface-muted)] text-[var(--color-primary)]"
              : "border-gray-200 bg-white text-gray-600"
          }`}
        >
          {t(l.labelKey)}
        </Link>
      ))}
    </nav>
  );
}
