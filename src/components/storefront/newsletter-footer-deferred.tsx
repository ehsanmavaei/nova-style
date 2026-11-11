"use client";

import dynamic from "next/dynamic";

const NewsletterFooter = dynamic(
  () => import("@/components/storefront/newsletter-footer").then((m) => m.NewsletterFooter),
  { ssr: false, loading: () => null },
);

export function NewsletterFooterDeferred() {
  return <NewsletterFooter />;
}
