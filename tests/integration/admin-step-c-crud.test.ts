import { DiscountAppliesTo, DiscountKind, StaffRole } from "@prisma/client";
import argon2 from "argon2";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { upsertPageFaTranslation, upsertFaqFaTranslation, upsertDiscountFaTranslation, upsertShippingMethodFaTranslation, upsertShippingZoneFaTranslation, upsertStoreSettingsFaTranslation } from "@/server/content/sync-fa";
import {
  syncPageEnTranslation,
  syncFaqEnTranslation,
  syncDiscountEnTranslation,
  syncShippingMethodEnTranslation,
  syncShippingZoneEnTranslation,
  syncStoreSettingsEnTranslation,
} from "@/server/content/sync-en";
import { loadCmsPageById } from "@/server/storefront/load-cms-page";
import { loadPublishedFaqs } from "@/server/storefront/load-faq";
import { mapStoreSettingsText } from "@/server/content/store-settings-map";
import { localizedDiscountName, localizedShippingMethodName, localizedShippingZoneName } from "@/server/content/checkout-snapshots";
import { POST as postPage } from "@/app/api/admin/pages/route";
import { PUT as putDiscount } from "@/app/api/admin/discounts/[id]/route";
import { PUT as putShippingMethod } from "@/app/api/admin/shipping/methods/[id]/route";
import { PUT as putStoreContent } from "@/app/api/admin/settings/store-content/route";
import * as getStaffModule from "@/server/auth/get-staff";

async function staffWithout(permission: string) {
  const phone = `0919${String(Date.now()).slice(-7)}`;
  const passwordHash = await argon2.hash("test-pass-12345", { type: argon2.argon2id });
  const staff = await prisma.staffUser.create({
    data: { phone, name: "no-perm", passwordHash, role: StaffRole.ORDER_HANDLER },
  });
  const all = await prisma.rolePermission.findMany({
    where: { role: StaffRole.ORDER_HANDLER },
    select: { permissionKey: true },
  });
  if (all.some((p) => p.permissionKey === permission)) {
  await prisma.rolePermission.deleteMany({
      where: { role: StaffRole.ORDER_HANDLER, permissionKey: permission },
    });
  }
  return staff;
}

describe("Step C admin CRUD translations", () => {
  afterEach(() => vi.restoreAllMocks());

  describe("Page", () => {
    it("FA-only shows FA on /en; FA+EN; FA update preserves EN; clearing EN falls back", async () => {
      const suffix = `page-c-${Date.now()}`;
      const page = await prisma.$transaction(async (tx) => {
        const row = await tx.page.create({
          data: {
            title: `صفحه ${suffix}`,
            body: "متن",
            slug: `page-${suffix}`,
            isPublished: true,
          },
        });
        await upsertPageFaTranslation(tx, row);
        return row;
      });
      let enView = await loadCmsPageById(page.id, "en");
      expect(enView?.title).toBe(`صفحه ${suffix}`);

      await prisma.$transaction(async (tx) => {
        await syncPageEnTranslation(tx, page.id, {
          title: "Page EN",
          body: "Body EN",
        });
      });
      enView = await loadCmsPageById(page.id, "en");
      expect(enView?.title).toBe("Page EN");

      await prisma.$transaction(async (tx) => {
        const updated = await tx.page.update({
          where: { id: page.id },
          data: { title: `صفحه ${suffix} ویرایش` },
        });
        await upsertPageFaTranslation(tx, updated);
      });
      const enRow = await prisma.pageTranslation.findUnique({
        where: { pageId_locale: { pageId: page.id, locale: "en" } },
      });
      expect(enRow?.title).toBe("Page EN");

      await prisma.$transaction(async (tx) => {
        await syncPageEnTranslation(tx, page.id, {});
      });
      expect(
        await prisma.pageTranslation.findUnique({
          where: { pageId_locale: { pageId: page.id, locale: "en" } },
        }),
      ).toBeNull();
      enView = await loadCmsPageById(page.id, "en");
      expect(enView?.title).toBe(`صفحه ${suffix} ویرایش`);

      await prisma.page.delete({ where: { id: page.id } });
    });
  });

  describe("FAQ", () => {
    it("FA-only, bilingual, preserve EN, clear EN", async () => {
      const suffix = `faq-c-${Date.now()}`;
      const faq = await prisma.$transaction(async (tx) => {
        const row = await tx.faq.create({
          data: { question: `سؤال ${suffix}`, answer: "پاسخ", isPublished: true, sortOrder: 999 },
        });
        await upsertFaqFaTranslation(tx, row);
        return row;
      });
      let items = await loadPublishedFaqs("en");
      let item = items.find((f) => f.id === faq.id);
      expect(item?.question).toBe(`سؤال ${suffix}`);

      await prisma.$transaction(async (tx) => {
        await syncFaqEnTranslation(tx, faq.id, { question: "Q EN", answer: "A EN" });
      });
      items = await loadPublishedFaqs("en");
      item = items.find((f) => f.id === faq.id);
      expect(item?.question).toBe("Q EN");

      await prisma.$transaction(async (tx) => {
        const updated = await tx.faq.update({
          where: { id: faq.id },
          data: { question: `سؤال ${suffix} ۲` },
        });
        await upsertFaqFaTranslation(tx, updated);
      });
      const enRow = await prisma.faqTranslation.findUnique({
        where: { faqId_locale: { faqId: faq.id, locale: "en" } },
      });
      expect(enRow?.question).toBe("Q EN");

      await prisma.$transaction(async (tx) => {
        await syncFaqEnTranslation(tx, faq.id, {});
      });
      items = await loadPublishedFaqs("en");
      item = items.find((f) => f.id === faq.id);
      expect(item?.question).toBe(`سؤال ${suffix} ۲`);

      await prisma.faq.delete({ where: { id: faq.id } });
    });
  });

  describe("Discount name", () => {
    it("FA-only, bilingual, preserve EN, clear EN", async () => {
      const suffix = `disc-c-${Date.now()}`;
      const now = new Date();
      const discount = await prisma.$transaction(async (tx) => {
        const row = await tx.discount.create({
          data: {
            name: `تخفیف ${suffix}`,
            kind: DiscountKind.PERCENT,
            value: 10,
            startsAt: now,
            endsAt: new Date(now.getTime() + 86_400_000),
            appliesTo: DiscountAppliesTo.ALL,
          },
        });
        await upsertDiscountFaTranslation(tx, row);
        return row;
      });
      expect(await localizedDiscountName(discount.id, "en")).toBe(`تخفیف ${suffix}`);

      await prisma.$transaction(async (tx) => {
        await syncDiscountEnTranslation(tx, discount.id, { name: "Sale EN" });
      });
      expect(await localizedDiscountName(discount.id, "en")).toBe("Sale EN");

      await prisma.$transaction(async (tx) => {
        const updated = await tx.discount.update({
          where: { id: discount.id },
          data: { name: `تخفیف ${suffix} ۲` },
        });
        await upsertDiscountFaTranslation(tx, updated);
      });
      const enRow = await prisma.discountTranslation.findUnique({
        where: { discountId_locale: { discountId: discount.id, locale: "en" } },
      });
      expect(enRow?.name).toBe("Sale EN");

      await prisma.$transaction(async (tx) => {
        await syncDiscountEnTranslation(tx, discount.id, {});
      });
      expect(await localizedDiscountName(discount.id, "en")).toBe(`تخفیف ${suffix} ۲`);

      await prisma.discount.delete({ where: { id: discount.id } });
    });
  });

  describe("Shipping method and zone", () => {
    it("localizes names with FA fallback and EN overwrite", async () => {
      const suffix = `ship-c-${Date.now()}`;
      const method = await prisma.$transaction(async (tx) => {
        const row = await tx.shippingMethod.create({
          data: { name: `پست ${suffix}`, provider: "CUSTOM", sortOrder: 99, isActive: true },
        });
        await upsertShippingMethodFaTranslation(tx, row);
        return row;
      });
      const zone = await prisma.$transaction(async (tx) => {
        const row = await tx.shippingZone.create({
          data: { name: `منطقه ${suffix}`, isActive: true },
        });
        await upsertShippingZoneFaTranslation(tx, row);
        return row;
      });

      expect(await localizedShippingMethodName(method.id, "en")).toBe(`پست ${suffix}`);
      expect(await localizedShippingZoneName(zone.id, "en")).toBe(`منطقه ${suffix}`);

      await prisma.$transaction(async (tx) => {
        await syncShippingMethodEnTranslation(tx, method.id, { name: "Post EN" });
        await syncShippingZoneEnTranslation(tx, zone.id, { name: "Zone EN" });
      });
      expect(await localizedShippingMethodName(method.id, "en")).toBe("Post EN");
      expect(await localizedShippingZoneName(zone.id, "en")).toBe("Zone EN");

      await prisma.$transaction(async (tx) => {
        const m = await tx.shippingMethod.update({
          where: { id: method.id },
          data: { name: `پست ${suffix} ۲` },
        });
        await upsertShippingMethodFaTranslation(tx, m);
      });
      const mEn = await prisma.shippingMethodTranslation.findUnique({
        where: { methodId_locale: { methodId: method.id, locale: "en" } },
      });
      expect(mEn?.name).toBe("Post EN");

      await prisma.$transaction(async (tx) => {
        await syncShippingMethodEnTranslation(tx, method.id, {});
        await syncShippingZoneEnTranslation(tx, zone.id, {});
      });
      expect(await localizedShippingMethodName(method.id, "en")).toBe(`پست ${suffix} ۲`);

      await prisma.shippingMethod.delete({ where: { id: method.id } });
      await prisma.shippingZone.delete({ where: { id: zone.id } });
    });
  });

  describe("StoreSettings copy", () => {
    it("FA fallback on en locale and EN sync lifecycle", async () => {
      const before = await prisma.storeSettings.findUniqueOrThrow({ where: { id: 1 } });
      const faName = `فروشگاه ${Date.now()}`;
      try {
        await prisma.$transaction(async (tx) => {
          const updated = await tx.storeSettings.update({
            where: { id: 1 },
            data: { storeName: faName },
          });
          await upsertStoreSettingsFaTranslation(tx, updated);
          await tx.storeSettingsTranslation.updateMany({
            where: { settingsId: 1, locale: "en" },
            data: { storeName: "", address: null, defaultSeoTitle: null, defaultSeoDescription: null, maintenanceMessage: null },
          });
        });
        const enOnly = mapStoreSettingsText(
        await prisma.storeSettings.findUniqueOrThrow({
          where: { id: 1 },
          include: { translations: { where: { locale: { in: ["en", "fa"] } } } },
        }),
        "en",
        );
        expect(enOnly.storeName).toBe(faName);

        await prisma.$transaction(async (tx) => {
          await syncStoreSettingsEnTranslation(tx, 1, { storeName: "Store EN" });
        });
        const bilingual = mapStoreSettingsText(
          await prisma.storeSettings.findUniqueOrThrow({
            where: { id: 1 },
            include: { translations: { where: { locale: { in: ["en", "fa"] } } } },
          }),
          "en",
        );
        expect(bilingual.storeName).toBe("Store EN");

        await prisma.$transaction(async (tx) => {
          await syncStoreSettingsEnTranslation(tx, 1, {});
        });
        expect(
          await prisma.storeSettingsTranslation.findUnique({
            where: { settingsId_locale: { settingsId: 1, locale: "en" } },
          }),
        ).toBeNull();
        const afterClear = mapStoreSettingsText(
          await prisma.storeSettings.findUniqueOrThrow({
            where: { id: 1 },
            include: { translations: { where: { locale: { in: ["en", "fa"] } } } },
          }),
          "en",
        );
        expect(afterClear.storeName).toBe(faName);
      } finally {
        await prisma.$transaction(async (tx) => {
          const updated = await tx.storeSettings.update({
            where: { id: 1 },
            data: {
              storeName: before.storeName,
              address: before.address,
              defaultSeoTitle: before.defaultSeoTitle,
              defaultSeoDescription: before.defaultSeoDescription,
              maintenanceMessage: before.maintenanceMessage,
            },
          });
          await upsertStoreSettingsFaTranslation(tx, updated);
        });
        await prisma.storeSettingsTranslation.deleteMany({ where: { settingsId: 1, locale: "en" } });
      }
    });
  });

  describe("permission_denied stable codes", () => {
    it("content.manage on pages POST", async () => {
      const staff = await staffWithout("content.manage");
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
      const res = await postPage(
        new Request("http://localhost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "x", body: "y" }),
        }),
      );
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ code: "permission_denied", permission: "content.manage" });
      await prisma.staffUser.delete({ where: { id: staff.id } });
    });

    it("discounts.manage on discount PUT", async () => {
      const d = await prisma.discount.findFirstOrThrow();
      const staff = await staffWithout("discounts.manage");
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
      const res = await putDiscount(
        new Request("http://localhost", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: d.name }),
        }),
        { params: Promise.resolve({ id: d.id }) },
      );
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ code: "permission_denied", permission: "discounts.manage" });
      await prisma.staffUser.delete({ where: { id: staff.id } });
    });

    it("shipping.manage on shipping method PUT", async () => {
      const m = await prisma.shippingMethod.findFirstOrThrow();
      const staff = await staffWithout("shipping.manage");
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
      const res = await putShippingMethod(
        new Request("http://localhost", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: m.name }),
        }),
        { params: Promise.resolve({ id: m.id }) },
      );
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ code: "permission_denied", permission: "shipping.manage" });
      await prisma.staffUser.delete({ where: { id: staff.id } });
    });

    it("settings.manage on store content PUT", async () => {
      const staff = await staffWithout("settings.manage");
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
      const res = await putStoreContent(
        new Request("http://localhost", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeName: "x" }),
        }),
      );
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ code: "permission_denied", permission: "settings.manage" });
      await prisma.staffUser.delete({ where: { id: staff.id } });
    });
  });
});