import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { RouteProgressRoot } from "@/components/ui/route-progress-root";
import { getStoreTheme } from "@/server/settings/store-settings";
import fa from "../../messages/fa.json";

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

export const metadata: Metadata = {
  title: fa.app.metaTitle,
  description: fa.app.metaDescription,
};

/** Store theme comes from the database — never pre-render without DATABASE_URL (e.g. Docker build). */
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = await getStoreTheme();

  return (
    <html
      lang="fa"
      dir="rtl"
      className={vazirmatn.variable}
      style={
        {
          "--color-primary": theme.primaryColor,
          "--color-accent": theme.accentColor,
          "--radius": theme.radius,
        } as React.CSSProperties
      }
    >
      <body className={`${vazirmatn.className} min-h-dvh antialiased`}>
        <RouteProgressRoot />
        {children}
      </body>
    </html>
  );
}
