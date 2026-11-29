import { t } from "@/lib/i18n";
import { adminErrorMessage } from "@/lib/i18n/admin-error-codes";
import { PERMISSION_KEYS } from "@/server/rbac/permissions";

export type PermissionCopy = {
  label: string;
  hint: string;
};

const SENSITIVE_KEYS = new Set<string>([
  "products.delete",
  "orders.refund",
  "customers.block",
  "payments.read",
  "payments.manage",
  "staff.manage",
]);

export type PermissionGroup = {
  id: string;
  title: string;
  keys: string[];
};

const PERMISSION_GROUP_DEFS: { id: string; prefixes: string[] }[] = [
  { id: "products", prefixes: ["products."] },
  { id: "catalog", prefixes: ["categories.", "brands."] },
  { id: "attributes", prefixes: ["attributes."] },
  { id: "inventory", prefixes: ["inventory."] },
  { id: "orders", prefixes: ["orders."] },
  { id: "returns", prefixes: ["returns."] },
  { id: "customers", prefixes: ["customers."] },
  { id: "discounts", prefixes: ["discounts."] },
  { id: "payments", prefixes: ["payments.", "shipping."] },
  { id: "content", prefixes: ["content."] },
  { id: "reviews", prefixes: ["reviews."] },
  { id: "notifications", prefixes: ["notifications."] },
  { id: "settings", prefixes: ["settings."] },
  { id: "staff", prefixes: ["staff."] },
  { id: "reports", prefixes: ["reports."] },
  { id: "activity", prefixes: ["activity."] },
  { id: "integrations", prefixes: ["integrations."] },
];

function permissionPartKey(key: string, part: "label" | "hint"): Parameters<typeof t>[0] {
  const dot = key.indexOf(".");
  if (dot <= 0) {
    return `admin.permissions.${key}.${part}` as Parameters<typeof t>[0];
  }
  const domain = key.slice(0, dot);
  const action = key.slice(dot + 1);
  return `admin.permissions.${domain}.${action}.${part}` as Parameters<typeof t>[0];
}

export function permissionCopy(key: string): PermissionCopy {
  const label = t(permissionPartKey(key, "label"));
  const hint = t(permissionPartKey(key, "hint"));
  const labelMissing = label === permissionPartKey(key, "label");
  if (labelMissing) {
    return { label: key, hint: "" };
  }
  return { label, hint: hint === permissionPartKey(key, "hint") ? "" : hint };
}

export function permissionLabel(key: string): string {
  return permissionCopy(key).label || key;
}

export function permissionHint(key: string): string {
  return permissionCopy(key).hint;
}

export function isSensitivePermission(key: string): boolean {
  if (SENSITIVE_KEYS.has(key)) return true;
  return (
    key.endsWith(".delete") ||
    key.endsWith(".refund") ||
    key.endsWith(".block") ||
    key.startsWith("payments.") ||
    key === "staff.manage"
  );
}

/** Keys from `PERMISSION_KEYS` that have no label in message catalogs. */
export function keysMissingLabels(keys: readonly string[] = PERMISSION_KEYS): string[] {
  return keys.filter((key) => {
    const label = t(permissionPartKey(key, "label"));
    return label === permissionPartKey(key, "label");
  });
}

export function permissionDeniedMessage(key?: string): string {
  if (!key) return t("errors.permissionDenied");
  return t("admin.permissions.deniedFor", { permission: permissionLabel(key) });
}

export function groupPermissionKeys(keys: readonly string[]): PermissionGroup[] {
  const indexed = keys.map((key, index) => ({ key, index }));
  const used = new Set<string>();
  const groups: PermissionGroup[] = [];

  for (const def of PERMISSION_GROUP_DEFS) {
    const matched = indexed
      .filter(
        (item) => !used.has(item.key) && def.prefixes.some((prefix) => item.key.startsWith(prefix)),
      )
      .sort((a, b) => {
        const prefixA = def.prefixes.findIndex((prefix) => a.key.startsWith(prefix));
        const prefixB = def.prefixes.findIndex((prefix) => b.key.startsWith(prefix));
        if (prefixA !== prefixB) return prefixA - prefixB;
        return a.index - b.index;
      });
    if (!matched.length) continue;
    for (const item of matched) used.add(item.key);
    const titleKey = `admin.permissions.groups.${def.id}` as Parameters<typeof t>[0];
    groups.push({
      id: def.id,
      title: t(titleKey),
      keys: matched.map((item) => item.key),
    });
  }

  const other = indexed.filter((item) => !used.has(item.key)).map((item) => item.key);
  if (other.length) {
    groups.push({
      id: "other",
      title: t("admin.permissions.groups.other"),
      keys: other,
    });
  }
  return groups;
}

type ApiErrorBody = { error?: unknown; message?: unknown; code?: unknown; permission?: unknown } | null | undefined;

/** User-facing text for an admin API error payload (maps stable codes via admin locale). */
export function adminErrorText(body: ApiErrorBody, fallback: string): string {
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (code) {
    const permission = typeof body?.permission === "string" ? body.permission : undefined;
    const max = typeof (body as { max?: unknown })?.max === "string" ? (body as { max: string }).max : undefined;
    return adminErrorMessage(code, {
      ...(permission ? { permission } : {}),
      ...(max ? { max } : {}),
    });
  }
  const error = typeof body?.error === "string" ? body.error.trim() : "";
  if (error) {
    if (error === "Forbidden" || error === "forbidden") {
      return permissionDeniedMessage(typeof body?.permission === "string" ? body.permission : undefined);
    }
    if (error.includes(".") && permissionLabel(error) !== error) {
      return permissionDeniedMessage(error);
    }
    const mapped = adminErrorMessage(error);
    return mapped !== t("errors.generic") ? mapped : error;
  }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (message) return message;
  return fallback;
}

export async function readAdminError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return adminErrorText(body, fallback);
  } catch {
    return fallback;
  }
}