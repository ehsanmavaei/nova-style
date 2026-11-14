import { Suspense } from "react";
import {
  HomepageConfigSkeleton,
  HomepageSectionsStreaming,
} from "@/components/storefront/home/home-sections-streaming";
import { loadHomepageSections } from "@/server/storefront/nav";

export const revalidate = 300;

async function StoreHomeContent() {
  const sections = await loadHomepageSections();
  return <HomepageSectionsStreaming sections={sections} />;
}

export default function StoreHomePage() {
  return (
    <main className="w-full overflow-x-hidden">
      <Suspense fallback={<HomepageConfigSkeleton />}>
        <StoreHomeContent />
      </Suspense>
    </main>
  );
}