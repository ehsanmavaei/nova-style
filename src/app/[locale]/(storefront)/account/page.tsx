import { AccountProfileForm } from "@/components/storefront/account-profile-form";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { t } from "@/lib/i18n";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";

export default async function AccountProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.profile.title")}</h2>
      <AccountProfileForm
        phone={customer.phone}
        initialFirstName={customer.firstName ?? ""}
        initialLastName={customer.lastName ?? ""}
      />
    </section>
  );
}
