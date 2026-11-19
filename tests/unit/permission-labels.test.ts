import { describe, expect, it } from "vitest";
import { PERMISSION_KEYS } from "@/server/rbac/permissions";
import {
  PERMISSION_LABELS,
  adminErrorText,
  groupPermissionKeys,
  isSensitivePermission,
  keysMissingLabels,
  permissionCopy,
  permissionDeniedMessage,
  permissionLabel,
} from "@/lib/permissions/permission-labels";

describe("permission labels", () => {
  it("covers every permission key", () => {
    expect(keysMissingLabels(PERMISSION_KEYS)).toEqual([]);
    for (const key of PERMISSION_KEYS) {
      expect(PERMISSION_LABELS[key].label.length).toBeGreaterThan(0);
      expect(PERMISSION_LABELS[key].hint.length).toBeGreaterThan(0);
      expect(PERMISSION_LABELS[key].hint.trim().split(/\s+/).length).toBeLessThanOrEqual(8);
    }
  });

  it("falls back to the raw key", () => {
    expect(permissionLabel("not.a.key")).toBe("not.a.key");
    expect(permissionCopy("not.a.key")).toEqual({ label: "not.a.key", hint: "" });
    expect(permissionDeniedMessage("not.a.key")).toContain("not.a.key");
  });

  it("groups every known key under a Persian heading", () => {
    const groups = groupPermissionKeys(PERMISSION_KEYS);
    const grouped = groups.flatMap((group) => group.keys);
    expect([...grouped].sort()).toEqual([...PERMISSION_KEYS].sort());
    expect(groups.map((group) => group.title)).toEqual(
      expect.arrayContaining([
        "محصولات",
        "دسته‌ها و برندها",
        "انبار",
        "سفارش‌ها",
        "مرجوعی‌ها",
        "مشتریان",
        "تخفیف‌ها",
        "پرداخت و ارسال",
        "محتوا",
        "تنظیمات",
      ]),
    );
    const payments = groups.find((group) => group.id === "payments");
    expect(payments?.keys).toEqual(["payments.read", "payments.manage", "shipping.manage"]);
  });

  it("puts an unknown key in سایر and does not throw", () => {
    const groups = groupPermissionKeys(["custom.unknown"]);
    expect(groups).toEqual([{ id: "other", title: "سایر", keys: ["custom.unknown"] }]);
  });

  it("marks delete, refund, block, payments, and staff management", () => {
    for (const key of [
      "products.delete",
      "orders.refund",
      "customers.block",
      "payments.read",
      "payments.manage",
      "staff.manage",
      "future.delete",
    ]) {
      expect(isSensitivePermission(key)).toBe(true);
    }
    expect(isSensitivePermission("products.read")).toBe(false);
    expect(isSensitivePermission("inventory.adjust")).toBe(false);
  });

  it("uses the Persian label in a denied message", () => {
    expect(permissionDeniedMessage("products.write")).toBe(
      "برای این کار به دسترسی «ویرایش محصولات» نیاز است.",
    );
    expect(adminErrorText({ error: "Forbidden", message: permissionDeniedMessage("orders.refund") }, "x")).toBe(
      "برای این کار به دسترسی «بازپرداخت سفارش» نیاز است.",
    );
    expect(adminErrorText({ error: "products.write" }, "x")).toContain("ویرایش محصولات");
    expect(adminErrorText({ error: "نام نامعتبر است" }, "x")).toBe("نام نامعتبر است");
  });
});
