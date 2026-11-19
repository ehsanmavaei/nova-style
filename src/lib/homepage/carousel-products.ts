type WithImages = {
  images: { keyMd?: string | null }[];
};

export const MIN_HOME_CAROUSEL_PRODUCTS = 4;

export function filterProductsForHomeCarousel<T extends WithImages>(products: T[]): T[] {
  return products.filter((p) => p.images.some((img) => Boolean(img.keyMd)));
}

export function hasHomeCarouselProducts<T extends WithImages>(products: T[]): boolean {
  return filterProductsForHomeCarousel(products).length >= MIN_HOME_CAROUSEL_PRODUCTS;
}