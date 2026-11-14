import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardList,
  FileSpreadsheet,
  Home,
  Image,
  LayoutDashboard,
  Menu,
  MessageCircleQuestion,
  MessagesSquare,
  Package,
  Palette,
  Shapes,
  Shield,
  ShoppingCart,
  Sparkles,
  Tags,
  Undo2,
  Upload,
  Wallet,
  Webhook,
} from "lucide-react";

export const ADMIN_NAV_ICONS: Record<string, LucideIcon> = {
  "/admin/dashboard": LayoutDashboard,
  "/admin/products": Package,
  "/admin/categories": Tags,
  "/admin/brands": Sparkles,
  "/admin/attributes": Shapes,
  "/admin/products/import": Upload,
  "/admin/orders": ShoppingCart,
  "/admin/payments": Wallet,
  "/admin/returns": Undo2,
  "/admin/inventory": Boxes,
  "/admin/inventory/log": ClipboardList,
  "/admin/homepage": Home,
  "/admin/banners": Image,
  "/admin/menus": Menu,
  "/admin/reviews": MessagesSquare,
  "/admin/questions": MessageCircleQuestion,
  "/admin/reports": BarChart3,
  "/admin/activity": Activity,
  "/admin/staff": Shield,
  "/admin/settings/theme": Palette,
  "/admin/webhooks": Webhook,
};

export function AdminNavIcon({ href, className }: { href: string; className?: string }) {
  const Icon = ADMIN_NAV_ICONS[href] ?? FileSpreadsheet;
  return <Icon className={className} aria-hidden />;
}
