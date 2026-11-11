import { redirect } from "next/navigation";
import { AccountNav } from "@/components/storefront/account-nav";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { t } from "@/lib/i18n";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    redirect("/login?next=/account");
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 overflow-x-hidden px-4 py-8 pb-28 md:px-8">
      <h1 className="text-2xl font-bold text-gray-900">{t("account.title")}</h1>
      <AccountNav />
      {children}
    </main>
  );
}
