"use client";

import dynamic from "next/dynamic";

const ProductReviewsBlock = dynamic(
  () => import("@/components/storefront/product-reviews-block").then((m) => m.ProductReviewsBlock),
  { ssr: false, loading: () => null },
);

const ProductQuestionsBlock = dynamic(
  () => import("@/components/storefront/product-questions-block").then((m) => m.ProductQuestionsBlock),
  { ssr: false, loading: () => null },
);

export function ProductReviewsDeferred({ productSlug }: { productSlug: string }) {
  return <ProductReviewsBlock productSlug={productSlug} />;
}

export function ProductQuestionsDeferred({ productSlug }: { productSlug: string }) {
  return <ProductQuestionsBlock productSlug={productSlug} />;
}
