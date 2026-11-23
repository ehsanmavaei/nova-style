import { notFound } from "next/navigation";
import { LOCALES, isShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { HtmlLocaleSync } from "@/components/i18n/html-locale-sync";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { RouteProgressRoot } from "@/components/ui/route-progress-root";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

/** Locale must come from the URL segment at request time — avoid SSG with the wrong default locale. */
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: raw } = await params;
  if (!isShopLocale(raw)) {
    notFound();
  }
  const locale = bindRequestI18nFromParam(raw);
  const messages = getMessagesForLocale(locale);

  return (
    <LocaleProvider locale={locale} messages={messages}>
      <HtmlLocaleSync locale={locale} />
      <RouteProgressRoot />
      {children}
    </LocaleProvider>
  );
}