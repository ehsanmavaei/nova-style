import { normalizePersianText } from "@/lib/persian/normalize-text";

const INVALID = /[^\p{L}\p{N}\s-]/gu;

export function slugifyPersian(input: string): string {
  const base = normalizePersianText(input)
    .replace(INVALID, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "item";
}

export function productPublicPath(slug: string): string {
  return `/p/${slug}`;
}

export function shouldRecordSlugRedirect(oldSlug: string, newSlug: string): boolean {
  return oldSlug !== newSlug && oldSlug.length > 0 && newSlug.length > 0;
}
