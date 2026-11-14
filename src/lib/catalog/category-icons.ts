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
  { id: "shirt", label: "پیراهن", Icon: Shirt },
  { id: "scissors", label: "برش/دامن", Icon: Scissors },
  { id: "shopping-bag", label: "کیف", Icon: ShoppingBag },
  { id: "gem", label: "اکسسوری", Icon: Gem },
  { id: "watch", label: "ساعت", Icon: Watch },
  { id: "layers", label: "لایه‌ها", Icon: Layers },
  { id: "sparkles", label: "ویژه", Icon: Sparkles },
  { id: "package", label: "بسته", Icon: Package },
  { id: "tag", label: "برچسب", Icon: Tag },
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