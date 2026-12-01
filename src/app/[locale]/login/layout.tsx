import type { Metadata } from "next";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { t } from "@/lib/i18n";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";

type Props = { params: Promise<{ locale: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const locale = bindRequestI18nFromParam((await params).locale);
  return buildStorefrontPageMetadata(locale, "/login", { title: t("store.aria.login"), noindex: true });
}

export default function LoginLayout({ children }: Props) {
  return children;
}