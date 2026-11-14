import { CategoryStripScroller } from "@/components/storefront/nova/category-strip-scroller";
import { loadHomeCategoryStripItems } from "@/server/storefront/home-category-strip";

export async function HomeCategoryStrip() {
  const items = await loadHomeCategoryStripItems();
  return <CategoryStripScroller items={items} />;
}