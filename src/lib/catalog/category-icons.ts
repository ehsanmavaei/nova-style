import {
  Gem,
  Layers,
  Package,
  Scissors,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tag,
  Watch,
  type LucideIcon,
} from "lucide-react";

/** Lucide icons staff can pick for categories (store `iconName` as the map key). */
export const CATEGORY_LUCIDE_ICON_OPTIONS = [
  { id: "shirt", labelKey: "catalog.categories.iconOptions.shirt", Icon: Shirt },
  { id: "scissors", labelKey: "catalog.categories.iconOptions.scissors", Icon: Scissors },
  { id: "shopping-bag", labelKey: "catalog.categories.iconOptions.shoppingBag", Icon: ShoppingBag },
  { id: "gem", labelKey: "catalog.categories.iconOptions.gem", Icon: Gem },
  { id: "watch", labelKey: "catalog.categories.iconOptions.watch", Icon: Watch },
  { id: "layers", labelKey: "catalog.categories.iconOptions.layers", Icon: Layers },
  { id: "sparkles", labelKey: "catalog.categories.iconOptions.sparkles", Icon: Sparkles },
  { id: "package", labelKey: "catalog.categories.iconOptions.package", Icon: Package },
  { id: "tag", labelKey: "catalog.categories.iconOptions.tag", Icon: Tag },
] as const;

export type CategoryLucideIconId = (typeof CATEGORY_LUCIDE_ICON_OPTIONS)[number]["id"];

const ICON_BY_ID = new Map<string, LucideIcon>(
  CATEGORY_LUCIDE_ICON_OPTIONS.map((o) => [o.id, o.Icon]),
);

export function categoryLucideIcon(iconName: string | null | undefined): LucideIcon | null {
  if (!iconName?.trim()) return null;
  return ICON_BY_ID.get(iconName.trim()) ?? null;
}

export function isAllowedCategoryIconName(value: string): value is CategoryLucideIconId {
  return CATEGORY_LUCIDE_ICON_OPTIONS.some((o) => o.id === value);
}