import { t } from "@/lib/i18n";
import type { PermissionKey } from "@/server/rbac/permissions";

export type PermissionCopy = {
  label: string;
  hint: string;
};

/** Persian copy for every permission key. The key itself is never rewritten. */
export const PERMISSION_LABELS: Record<PermissionKey, PermissionCopy> = {
  "products.read": {
    label: "مشاهده محصولات",
    hint: "لیست و جزئیات محصولات را می‌بیند",
  },
  "products.write": {
    label: "ویرایش محصولات",
    hint: "محصول اضافه و ویرایش می‌کند",
  },
  "products.delete": {
    label: "حذف محصولات",
    hint: "می‌تواند محصول را پاک کند",
  },
  "products.import": {
    label: "ورود محصولات",
    hint: "محصولات را از فایل وارد می‌کند",
  },
  "categories.write": {
    label: "ویرایش دسته‌ها",
    hint: "دسته اضافه و ویرایش می‌کند",
  },
  "brands.write": {
    label: "ویرایش برندها",
    hint: "برند اضافه و ویرایش می‌کند",
  },
  "attributes.write": {
    label: "ویرایش ویژگی‌ها",
    hint: "ویژگی محصول را تغییر می‌دهد",
  },
  "inventory.read": {
    label: "مشاهده انبار",
    hint: "موجودی کالاها را می‌بیند",
  },
  "inventory.adjust": {
    label: "اصلاح موجودی",
    hint: "تعداد موجودی انبار را تغییر می‌دهد",
  },
  "orders.read": {
    label: "مشاهده سفارش‌ها",
    hint: "لیست و جزئیات سفارش را می‌بیند",
  },
  "orders.write": {
    label: "ویرایش سفارش",
    hint: "وضعیت سفارش را تغییر می‌دهد",
  },
  "orders.refund": {
    label: "بازپرداخت سفارش",
    hint: "پول سفارش را به مشتری برمی‌گرداند",
  },
  "orders.create": {
    label: "ثبت سفارش",
    hint: "سفارش جدید برای مشتری ثبت می‌کند",
  },
  "returns.manage": {
    label: "مدیریت مرجوعی",
    hint: "درخواست مرجوعی را بررسی می‌کند",
  },
  "customers.read": {
    label: "مشاهده مشتریان",
    hint: "اطلاعات مشتریان را می‌بیند",
  },
  "customers.write": {
    label: "ویرایش مشتریان",
    hint: "اطلاعات مشتری را تغییر می‌دهد",
  },
  "customers.block": {
    label: "مسدود کردن مشتری",
    hint: "می‌تواند حساب مشتری را ببندد",
  },
  "discounts.manage": {
    label: "مدیریت تخفیف‌ها",
    hint: "کد تخفیف می‌سازد و تغییر می‌دهد",
  },
  "shipping.manage": {
    label: "مدیریت ارسال",
    hint: "روش و هزینه ارسال را تنظیم می‌کند",
  },
  "payments.read": {
    label: "مشاهده پرداخت‌ها",
    hint: "وضعیت پرداخت‌ها را می‌بیند",
  },
  "payments.manage": {
    label: "مدیریت پرداخت",
    hint: "تنظیمات پرداخت را تغییر می‌دهد",
  },
  "content.manage": {
    label: "مدیریت محتوا",
    hint: "بنر، منو و صفحه را ویرایش می‌کند",
  },
  "reviews.moderate": {
    label: "بررسی نظرات",
    hint: "نظر مشتریان را تأیید یا رد می‌کند",
  },
  "notifications.manage": {
    label: "مدیریت اعلان‌ها",
    hint: "پیام و اعلان را تنظیم می‌کند",
  },
  "integrations.manage": {
    label: "مدیریت اتصال‌ها",
    hint: "وب‌هوک و اتصال بیرونی را تنظیم می‌کند",
  },
  "settings.manage": {
    label: "مدیریت تنظیمات",
    hint: "تنظیمات فروشگاه را تغییر می‌دهد",
  },
  "staff.manage": {
    label: "مدیریت کارکنان",
    hint: "کاربر و دسترسی نقش را تغییر می‌دهد",
  },
  "reports.read": {
    label: "مشاهده گزارش‌ها",
    hint: "گزارش فروش را می‌بیند",
  },
  "activity.read": {
    label: "مشاهده فعالیت‌ها",
    hint: "کارهایی که کارکنان کرده‌اند را می‌بیند",
  },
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

const PERMISSION_GROUP_DEFS: { id: string; title: string; prefixes: string[] }[] = [
  { id: "products", title: "محصولات", prefixes: ["products."] },
  { id: "catalog", title: "دسته‌ها و برندها", prefixes: ["categories.", "brands."] },
  { id: "attributes", title: "ویژگی‌ها", prefixes: ["attributes."] },
  { id: "inventory", title: "انبار", prefixes: ["inventory."] },
  { id: "orders", title: "سفارش‌ها", prefixes: ["orders."] },
  { id: "returns", title: "مرجوعی‌ها", prefixes: ["returns."] },
  { id: "customers", title: "مشتریان", prefixes: ["customers."] },
  { id: "discounts", title: "تخفیف‌ها", prefixes: ["discounts."] },
  { id: "payments", title: "پرداخت و ارسال", prefixes: ["payments.", "shipping."] },
  { id: "content", title: "محتوا", prefixes: ["content."] },
  { id: "reviews", title: "نظرات", prefixes: ["reviews."] },
  { id: "notifications", title: "اعلان‌ها", prefixes: ["notifications."] },
  { id: "settings", title: "تنظیمات", prefixes: ["settings."] },
  { id: "staff", title: "کارکنان", prefixes: ["staff."] },
  { id: "reports", title: "گزارش‌ها", prefixes: ["reports."] },
  { id: "activity", title: "فعالیت‌ها", prefixes: ["activity."] },
  { id: "integrations", title: "یکپارچه‌سازی", prefixes: ["integrations."] },
];

export function permissionCopy(key: string): PermissionCopy {
  const known = (PERMISSION_LABELS as Record<string, PermissionCopy | undefined>)[key];
  if (known?.label) return known;
  return { label: key, hint: "" };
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

/** Keys from `keys` that have no entry in the shared map. */
export function keysMissingLabels(keys: readonly string[]): string[] {
  return keys.filter((key) => !Object.prototype.hasOwnProperty.call(PERMISSION_LABELS, key));
}

export function permissionDeniedMessage(key?: string): string {
  if (!key) return t("errors.permissionDenied");
  return `برای این کار به دسترسی «${permissionLabel(key)}» نیاز است.`;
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
    groups.push({ id: def.id, title: def.title, keys: matched.map((item) => item.key) });
  }

  const other = indexed.filter((item) => !used.has(item.key)).map((item) => item.key);
  if (other.length) groups.push({ id: "other", title: "سایر", keys: other });
  return groups;
}

type ApiErrorBody = { error?: unknown; message?: unknown } | null | undefined;

/** User-facing text for an admin API error. Known permission keys become Persian labels. */
export function adminErrorText(body: ApiErrorBody, fallback: string): string {
  const error = typeof body?.error === "string" ? body.error.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (error === "Forbidden" || error === "forbidden") {
    return message || permissionDeniedMessage();
  }
  if (error && Object.prototype.hasOwnProperty.call(PERMISSION_LABELS, error)) {
    return permissionDeniedMessage(error);
  }
  if (error) return error;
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
