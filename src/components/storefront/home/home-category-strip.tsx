import { CategoryStripScroller } from "@/components/storefront/nova/category-strip-scroller";
import { getActiveLocale } from "@/lib/i18n";
import { loadHomeCategoryStripItems } from "@/server/storefront/home-category-strip";

export async function HomeCategoryStrip() {
  const items = await loadHomeCategoryStripItems(getActiveLocale());
  return <CategoryStripScroller items={items} />;
}