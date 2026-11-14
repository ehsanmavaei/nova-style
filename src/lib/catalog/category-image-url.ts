import { mediaUrlFromKey } from "@/lib/media";

function variantBase(imageKey: string): string {
  return imageKey.trim().replace(/\/(thumb|md|lg|xl)\.webp$/, "");
}

/** Storefront / admin thumb — prefers thumb variant; accepts legacy md-only keys from seed. */
export function categoryImageThumbUrl(imageKey: string | null | undefined): string | null {
  if (!imageKey?.trim()) return null;
  const key = imageKey.trim();
  if (key.endsWith("/md.webp")) {
    return mediaUrlFromKey(key.replace("/md.webp", "/thumb.webp"));
  }
  return mediaUrlFromKey(key.endsWith("/thumb.webp") ? key : `${variantBase(key)}/thumb.webp`);
}

/** Strip cards (~88px display) — md variant (800px long edge). */
export function categoryImageMdUrl(imageKey: string | null | undefined): string | null {
  if (!imageKey?.trim()) return null;
  const key = imageKey.trim();
  if (key.endsWith("/md.webp")) {
    return mediaUrlFromKey(key);
  }
  return mediaUrlFromKey(`${variantBase(key)}/md.webp`);
}

/** Gender cards and larger placements — lg variant (1600px). */
export function categoryImageLgUrl(imageKey: string | null | undefined): string | null {
  if (!imageKey?.trim()) return null;
  return mediaUrlFromKey(`${variantBase(imageKey.trim())}/lg.webp`);
}

export function categoryImageVariantKeys(imageKey: string): string[] {
  const base = variantBase(imageKey);
  return [`${base}/thumb.webp`, `${base}/md.webp`, `${base}/lg.webp`, `${base}/xl.webp`];
}