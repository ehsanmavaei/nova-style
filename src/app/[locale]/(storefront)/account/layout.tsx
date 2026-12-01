import { redirectStorefront } from "@/lib/i18n/server-redirect";
import type { Metadata } from "next";
import { AccountNav } from "@/components/storefront/account-nav";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { t } from "@/lib/i18n";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Pick<LayoutProps, "params">): Promise<Metadata> {
  const locale = bindRequestI18nFromParam((await params).locale);
  return buildStorefrontPageMetadata(locale, "/account", { title: t("account.title"), noindex: true });
}

export default async function AccountLayout({ children, params }: LayoutProps) {
  bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) {
    await redirectStorefront("/login?next=/account");
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 overflow-x-hidden px-4 py-8 pb-28 md:px-8">
      <h1 className="text-2xl font-bold text-gray-900">{t("account.title")}</h1>
      <AccountNav />
      {children}
    </main>
  );
}
