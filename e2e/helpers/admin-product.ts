import { expect, type APIRequestContext } from "@playwright/test";
import { adminLogin } from "./store-locale";

export type AdminProductDetail = {
  id: string;
  name: string;
  slug: string;
  primaryCategoryId: string;
  brandId: string | null;
  status: string;
  shortDescription?: string | null;
  description?: string | null;
  variants: Array<Record<string, unknown>>;
};

/** Resolves a seeded product for admin PUT, restoring the canonical slug if a prior e2e run left it changed. */
export async function loadAdminProductByCanonicalSlug(
  request: APIRequestContext,
  canonicalSlug: string,
  searchHint = canonicalSlug.slice(0, 14),
): Promise<AdminProductDetail> {
  await adminLogin(request);

  let productId: string | undefined;
  const summary = await request.get(`/api/storefront/products/${canonicalSlug}/summary`);
  if (summary.ok()) {
    productId = ((await summary.json()) as { productId: string }).productId;
  }

  if (!productId) {
    const listRes = await request.get(`/api/admin/products?q=${encodeURIComponent(searchHint)}`);
    expect(listRes.ok()).toBeTruthy();
    const items = ((await listRes.json()) as { items: { id: string; slug: string }[] }).items ?? [];
    const hit =
      items.find((p) => p.slug === canonicalSlug) ??
      items.find((p) => p.slug.includes(canonicalSlug.slice(0, 8)));
    expect(hit, `admin product for slug ${canonicalSlug}`).toBeTruthy();
    productId = hit!.id;
  }

  const getRes = await request.get(`/api/admin/products/${productId}`);
  expect(getRes.ok()).toBeTruthy();
  const detail = ((await getRes.json()) as { item: AdminProductDetail }).item;

  if (detail.slug !== canonicalSlug) {
    const put = await request.put(`/api/admin/products/${productId}`, {
      data: { ...detail, slug: canonicalSlug, variants: detail.variants },
    });
    expect(put.ok()).toBeTruthy();
    detail.slug = canonicalSlug;
  }

  return detail;
}