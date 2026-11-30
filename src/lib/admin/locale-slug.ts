const LOCALE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidLocaleSlug(slug: string): boolean {
  return LOCALE_SLUG_PATTERN.test(slug.trim());
}

export function normalizeLocaleSlugInput(raw: string): string {
  return raw.trim().toLowerCase();
}