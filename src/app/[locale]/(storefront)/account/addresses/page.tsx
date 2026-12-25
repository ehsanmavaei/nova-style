import { AccountAddressList } from "@/components/storefront/account-address-list";
import { t } from "@/lib/i18n";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";

export default async function AccountAddressesPage({ params }: { params: Promise<{ locale: string }> }) {
  bindRequestI18nFromParam((await params).locale);
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.addresses.title")}</h2>
      <AccountAddressList />
    </section>
  );
}
