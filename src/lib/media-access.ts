export const MEDIA_KEY_PREFIXES = [
  "nova-ref/",
  "nova-cutout/",
  "nova-hero/",
  "nova-stock/",
  "nova-seed/",
  "products/",
  "banners/",
  "categories/",
  "reviews/",
  "seed/",
  "starter/",
] as const;

export function normalizeMediaKeyFromPath(segments: string[]): string | null {
  const key = segments.map((s) => decodeURIComponent(s)).join("/").replace(/^\/+/, "");
  if (!key || key.includes("..") || key.includes("\\")) return null;
  const allowed = MEDIA_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
  return allowed ? key : null;
}
