import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { RouteProgressRoot } from "@/components/ui/route-progress-root";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { textDirection, type ShopLocale } from "@/i18n/config";
import { bootstrapRequestI18n } from "@/lib/i18n/request-store";
import { t } from "@/lib/i18n";
import { getStoreTheme } from "@/server/settings/store-settings";

const vazirmatn = localFont({
  src: [
    {
      path: "../../public/fonts/vazirmatn/vazirmatn-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/vazirmatn/vazirmatn-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/vazirmatn/vazirmatn-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
});

const inter = localFont({
  src: [
    {
      path: "../../public/fonts/inter/inter-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/inter/inter-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/inter/inter-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  await bootstrapRequestI18n();
  return {
    title: t("app.metaTitle"),
    description: t("app.metaDescription"),
  };
}

/** Store theme comes from the database — never pre-render without DATABASE_URL (e.g. Docker build). */
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, messages } = await bootstrapRequestI18n();
  const dir = textDirection(locale);
  const theme = await getStoreTheme();
  const fontClass = localeBodyFont(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${vazirmatn.variable} ${inter.variable}`}
      style={
        {
          "--color-primary": theme.primaryColor,
          "--color-accent": theme.accentColor,
          "--radius": theme.radius,
        } as React.CSSProperties
      }
    >
      <body className={`${fontClass} min-h-dvh antialiased`}>
        <LocaleProvider locale={locale} messages={messages}>
          <RouteProgressRoot />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}

function localeBodyFont(locale: ShopLocale): string {
  return locale === "en" ? inter.className : vazirmatn.className;
}