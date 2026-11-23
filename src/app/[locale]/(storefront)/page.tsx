import { Suspense } from "react";
import {
  HomepageConfigSkeleton,
  HomepageSectionsStreaming,
} from "@/components/storefront/home/home-sections-streaming";
import type { Metadata } from "next";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontMetadata } from "@/lib/seo/page-metadata";
import { t } from "@/lib/i18n";
import { loadHomepageSections } from "@/server/storefront/nav";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = bindRequestI18nFromParam(raw);
  return buildStorefrontMetadata(locale, "/", {
    title: t("app.metaTitle"),
    description: t("app.metaDescription"),
  });
}

async function StoreHomeContent() {
  const sections = await loadHomepageSections();
  return <HomepageSectionsStreaming sections={sections} />;
}

export default function StoreHomePage() {
  return (
    <main className="w-full overflow-x-hidden" data-testid="storefront-home">
      <Suspense fallback={<HomepageConfigSkeleton />}>
        <StoreHomeContent />
      </Suspense>
    </main>
  );
}