import { Suspense } from "react";
import {
  HomepageConfigSkeleton,
  HomepageSectionsStreaming,
} from "@/components/storefront/home/home-sections-streaming";
import type { Metadata } from "next";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { t } from "@/lib/i18n";
import { JsonLd } from "@/components/storefront/json-ld";
import { organizationJsonLd, webSiteJsonLd } from "@/lib/seo/json-ld";
import { absoluteStorefrontUrl } from "@/lib/seo/social-meta";
import { loadHomepageSections, loadStoreShellData } from "@/server/storefront/nav";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = bindRequestI18nFromParam(raw);
  return buildStorefrontPageMetadata(locale, "/", {
    title: t("app.metaTitle"),
    description: t("app.metaDescription"),
  });
}

async function StoreHomeContent({ locale }: { locale: import("@/i18n/config").ShopLocale }) {
  const [sections, shell] = await Promise.all([loadHomepageSections(), loadStoreShellData(locale)]);
  const homeUrl = absoluteStorefrontUrl(locale, "/");
  const storeName = shell.settings?.storeName ?? t("app.name");
  const org = organizationJsonLd({
    locale,
    name: storeName,
    url: homeUrl,
    description: shell.settings?.defaultSeoDescription ?? undefined,
  });
  const site = webSiteJsonLd({ locale, name: storeName, url: homeUrl });
  return (
    <>
      <JsonLd data={org} />
      <JsonLd data={site} />
      <HomepageSectionsStreaming sections={sections} />
    </>
  );
}

export default async function StoreHomePage({ params }: Props) {
  const locale = bindRequestI18nFromParam((await params).locale);
  return (
    <main className="w-full overflow-x-hidden" data-testid="storefront-home">
      <Suspense fallback={<HomepageConfigSkeleton />}>
        <StoreHomeContent locale={locale} />
      </Suspense>
    </main>
  );
}