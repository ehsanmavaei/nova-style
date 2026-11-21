import { CustomerLoginForm } from "@/components/shop/customer-login-form";
import { Link } from "@/i18n/navigation";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { t } from "@/lib/i18n";

type Props = { searchParams: Promise<{ next?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  const redirectTo = sp.next?.startsWith("/") ? sp.next : "/";
  return (
    <main className={`${novaStorefrontMain} flex min-h-[70vh] max-w-lg flex-col justify-center gap-6 overflow-x-hidden`}>
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <CustomerLoginForm redirectTo={redirectTo} />
      </div>
      <Link className="text-center text-sm text-[var(--color-primary)] underline" href="/">
        {t("pages.login.backHome")}
      </Link>
    </main>
  );
}
