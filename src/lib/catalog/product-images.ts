/** Maximum product gallery images (enforced on upload API and admin UI). */
export const PRODUCT_MAX_IMAGES = 8;

export const PRODUCT_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

export const PRODUCT_IMAGE_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);