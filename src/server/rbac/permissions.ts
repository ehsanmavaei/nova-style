import type { StaffRole } from "@prisma/client";

export const PERMISSION_KEYS = [
  "products.read",
  "products.write",
  "products.delete",
  "products.import",
  "categories.write",
  "brands.write",
  "attributes.write",
  "inventory.read",
  "inventory.adjust",
  "orders.read",
  "orders.write",
  "orders.refund",
  "orders.create",
  "returns.manage",
  "customers.read",
  "customers.write",
  "customers.block",
  "discounts.manage",
  "shipping.manage",
  "payments.read",
  "payments.manage",
  "content.manage",
  "reviews.moderate",
  "notifications.manage",
  "integrations.manage",
  "settings.manage",
  "staff.manage",
  "reports.read",
  "activity.read",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

const ALL: PermissionKey[] = [...PERMISSION_KEYS];

const MANAGER: PermissionKey[] = ALL.filter((k) => k !== "staff.manage");

const ORDER_HANDLER: PermissionKey[] = [
  "orders.read",
  "orders.write",
  "orders.refund",
  "orders.create",
  "returns.manage",
  "customers.read",
  "inventory.read",
  "payments.read",
];

const CONTENT_EDITOR: PermissionKey[] = [
  "products.read",
  "products.write",
  "categories.write",
  "brands.write",
  "attributes.write",
  "content.manage",
  "reviews.moderate",
];

export function defaultPermissionsForRole(role: StaffRole): PermissionKey[] {
  switch (role) {
    case "OWNER":
      return ALL;
    case "MANAGER":
      return MANAGER;
    case "ORDER_HANDLER":
      return ORDER_HANDLER;
    case "CONTENT_EDITOR":
      return CONTENT_EDITOR;
    default: {
      const exhaustive: never = role;
      return exhaustive;
    }
  }
}
