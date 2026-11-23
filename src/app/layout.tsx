import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { textDirection, type ShopLocale } from "@/i18n/config";
import { resolveShellLocale } from "@/lib/i18n/shell-locale";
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

export const metadata: Metadata = {
  title: "Online Shop",
  description: "Online Shop",
};

/** Store theme comes from the database — never pre-render without DATABASE_URL (e.g. Docker build). */
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await resolveShellLocale();
  const dir = textDirection(locale);
  const theme = await getStoreTheme();
  const fontClass = localeBodyFont(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${inter.variable}`}
      style={
        {
          "--color-primary": theme.primaryColor,
          "--color-accent": theme.accentColor,
          "--radius": theme.radius,
        } as React.CSSProperties
      }
    >
      <body className={`${fontClass} min-h-dvh antialiased`}>{children}</body>
    </html>
  );
}

function localeBodyFont(locale: ShopLocale): string {
  return locale === "en" ? inter.className : vazirmatn.className;
}