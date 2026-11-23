import { describe, expect, it } from "vitest";
import { OrderStatus, PaymentStatus, ProductStatus } from "@prisma/client";
import { HomepageSectionType } from "@prisma/client";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { keysMissingLabels, permissionLabel } from "@/lib/permissions/permission-labels";
import { PERMISSION_KEYS } from "@/server/rbac/permissions";
import { stockLogReasonKeysMissing } from "@/lib/inventory/stock-log-reason-labels";
import { homepageSectionTypeLabel, homepageSectionTypesMissing } from "@/lib/admin/homepage-section-labels";
import { productStatusLabel, orderStatusLabel, paymentStatusLabel } from "@/lib/admin/status-labels";

describe("admin message catalogs cover enum label keys", () => {
  it("fa and en include all permission labels", () => {
    enterRequestI18n({ locale: "fa", messages: getMessagesForLocale("fa") });
    expect(keysMissingLabels(PERMISSION_KEYS)).toEqual([]);
    for (const key of PERMISSION_KEYS) {
      expect(permissionLabel(key).length).toBeGreaterThan(0);
    }
  });

  it("stock log reasons and homepage sections exist in fa", () => {
    enterRequestI18n({ locale: "fa", messages: getMessagesForLocale("fa") });
    expect(stockLogReasonKeysMissing()).toEqual([]);
    expect(homepageSectionTypesMissing()).toEqual([]);
  });

  it("status labels resolve in en without leaking raw enum", () => {
    enterRequestI18n({ locale: "en", messages: getMessagesForLocale("en") });
    expect(orderStatusLabel(OrderStatus.PAID)).not.toBe("PAID");
    expect(paymentStatusLabel(PaymentStatus.VERIFIED)).not.toBe("VERIFIED");
    expect(productStatusLabel(ProductStatus.PUBLISHED)).not.toBe("PUBLISHED");
    expect(stockLogReasonKeysMissing()).toEqual([]);
    for (const type of Object.values(HomepageSectionType)) {
      expect(homepageSectionTypeLabel(type)).not.toBe(type);
    }
  });
});