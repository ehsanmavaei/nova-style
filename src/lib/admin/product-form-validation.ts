import { ProductStatus } from "@prisma/client";
import { isValidProductSlug } from "@/lib/catalog/product-slug";
import { variantRowValid } from "@/lib/catalog/variant-sku";

type VariantRowLike = { sku: string; price: number };

export type ProductFormTabId = "general" | "variants" | "images";

export type ProductFormCheckKey = "name" | "slug" | "category" | "variant";

export type ProductFormSnapshot = {
  name: string;
  slug: string;
  primaryCategoryId: string;
  status: ProductStatus;
  scheduledAt?: string | null;
  variants: VariantRowLike[];
};

export function productFormChecks(
  form: ProductFormSnapshot,
  slugAvailable: boolean | null,
): Record<ProductFormCheckKey, boolean> {
  const nameOk = form.name.trim().length > 0;
  const slugOk =
    form.slug.trim().length > 0 && isValidProductSlug(form.slug) && slugAvailable !== false;
  const categoryOk = Boolean(form.primaryCategoryId);
  const variantOk = form.variants.some((v) => variantRowValid(v.sku, v.price));
  return { name: nameOk, slug: slugOk, category: categoryOk, variant: variantOk };
}

export function productFormTabErrors(
  form: ProductFormSnapshot,
  slugAvailable: boolean | null,
): Partial<Record<ProductFormTabId, boolean>> {
  const checks = productFormChecks(form, slugAvailable);
  const errors: Partial<Record<ProductFormTabId, boolean>> = {};
  const scheduledOk =
    form.status !== ProductStatus.SCHEDULED || Boolean(form.scheduledAt?.trim());
  if (!checks.name || !checks.slug || !checks.category || !scheduledOk || slugAvailable === false) {
    errors.general = true;
  }
  const variantsInvalid =
    form.variants.length === 0 ||
    !checks.variant ||
    form.variants.some((v) => !variantRowValid(v.sku, v.price));
  if (variantsInvalid) {
    errors.variants = true;
  }
  return errors;
}

export type FocusTarget = { tab: ProductFormTabId; elementId: string };

export function firstInvalidFocusTarget(
  form: ProductFormSnapshot,
  slugAvailable: boolean | null,
): FocusTarget | null {
  if (!form.name.trim()) return { tab: "general", elementId: "product-name" };
  if (!form.slug.trim() || !isValidProductSlug(form.slug))
    return { tab: "general", elementId: "product-slug" };
  if (slugAvailable === false) return { tab: "general", elementId: "product-slug" };
  if (!form.primaryCategoryId) return { tab: "general", elementId: "product-category" };
  if (form.status === ProductStatus.SCHEDULED && !form.scheduledAt?.trim()) {
    return { tab: "general", elementId: "product-scheduled-at" };
  }
  for (let i = 0; i < form.variants.length; i++) {
    const v = form.variants[i]!;
    if (!v.sku.trim()) return { tab: "variants", elementId: `variant-${i}-sku` };
    if (v.price <= 0) return { tab: "variants", elementId: `variant-${i}-price` };
  }
  return null;
}