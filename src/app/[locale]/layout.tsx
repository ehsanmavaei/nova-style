import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LOCALES, isShopLocale, type ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: raw } = await params;
  if (!isShopLocale(raw)) {
    notFound();
  }
  const locale = raw as ShopLocale;
  setRequestLocale(locale);
  enterRequestI18n({ locale, messages: getMessagesForLocale(locale) });

  return children;
}