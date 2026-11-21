import { AccountAddressList } from "@/components/storefront/account-address-list";
import { t } from "@/lib/i18n";

export default function AccountAddressesPage() {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.addresses.title")}</h2>
      <AccountAddressList />
    </section>
  );
}
