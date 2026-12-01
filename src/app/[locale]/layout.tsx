import { notFound, permanentRedirect } from "next/navigation";
import { headers } from "next/headers";
import { LOCALES, isShopLocale, type ShopLocale } from "@/i18n/config";
import { isLocaleEnabledInMode } from "@/lib/i18n/locale-mode";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { HtmlLocaleSync } from "@/components/i18n/html-locale-sync";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { RouteProgressRoot } from "@/components/ui/route-progress-root";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { localizeStorefrontPath, stripLocalePrefix } from "@/lib/i18n/storefront-path";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateStaticParams() {
  try {
    const { enabled } = await getLocaleModeSnapshot();
    return enabled.map((locale) => ({ locale }));
  } catch {
    return LOCALES.map((locale) => ({ locale }));
  }
}

/** Locale must come from the URL segment at request time — avoid SSG with the wrong default locale. */
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: raw } = await params;
  if (!isShopLocale(raw)) {
    notFound();
  }
  const { mode, primaryLocale: primary } = await getLocaleModeSnapshot();
  if (!isLocaleEnabledInMode(mode, raw)) {
    const h = await headers();
    const pathname = h.get("x-pathname") ?? `/${raw}`;
    const { pathname: withoutLocale } = stripLocalePrefix(pathname);
    const search = h.get("x-search") ?? "";
    permanentRedirect(`${localizeStorefrontPath(withoutLocale, primary)}${search}`);
  }
  const locale: ShopLocale = bindRequestI18nFromParam(raw);
  const messages = getMessagesForLocale(locale);

  return (
    <LocaleProvider locale={locale} messages={messages}>
      <HtmlLocaleSync locale={locale} />
      <RouteProgressRoot />
      {children}
    </LocaleProvider>
  );
}