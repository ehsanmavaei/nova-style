import { execSync } from "node:child_process";
import { expect, type APIRequestContext } from "@playwright/test";

/** Slugs from `prisma/starter-catalog-slugs.ts` (seeded in e2e global setup). */
export const STARTER_PRIMARY_SLUG = "shomiz-linen-krem";
export const STARTER_SECONDARY_SLUG = "pirahan-mardane-sefid";
export const STARTER_COUPON_CODE = "POOSHAK10";

const FALLBACK_SLUGS = [STARTER_PRIMARY_SLUG, STARTER_SECONDARY_SLUG] as const;

type VariantRow = {
  id: string;
  sku?: string;
  available: number;
  allowBackorder: boolean;
};

type ProductSummary = { variants: VariantRow[] };

export async function fetchProductSummary(
  request: APIRequestContext,
  slug: string,
): Promise<ProductSummary> {
  const res = await request.get(`/api/storefront/products/${slug}/summary`);
  expect(res.ok(), `product summary for ${slug}`).toBeTruthy();
  return (await res.json()) as ProductSummary;
}

function restoreStarterInventoryIfNeeded(body: ProductSummary, _slug: string): void {
  const purchasable = body.variants.some((v) => v.available > 0 || v.allowBackorder);
  if (purchasable) return;
  execSync("npx tsx e2e/reset-starter-inventory.ts", {
    stdio: "pipe",
    cwd: process.cwd(),
    env: process.env,
  });
}

export async function pickPurchasableVariantId(
  request: APIRequestContext,
  slug: string = STARTER_PRIMARY_SLUG,
): Promise<string> {
  let body = await fetchProductSummary(request, slug);
  restoreStarterInventoryIfNeeded(body, slug);
  body = await fetchProductSummary(request, slug);
  const variant =
    body.variants.find((v) => v.available > 0 || v.allowBackorder) ?? body.variants[0];
  expect(variant, `variant for ${slug}`).toBeTruthy();
  return variant!.id;
}

export async function pickAdminInStockVariantId(request: APIRequestContext): Promise<string> {
  for (const slug of FALLBACK_SLUGS) {
    let res = await request.get(`/api/storefront/products/${slug}/summary`);
    if (!res.ok()) continue;
    let body = (await res.json()) as ProductSummary;
    restoreStarterInventoryIfNeeded(body, slug);
    res = await request.get(`/api/storefront/products/${slug}/summary`);
    if (!res.ok()) continue;
    body = (await res.json()) as ProductSummary;
    const variant =
      body.variants.find((v) => v.available > 0 || v.allowBackorder) ?? body.variants[0];
    if (variant) return variant.id;
  }
  throw new Error("no in-stock starter catalog variant — run e2e global seed");
}