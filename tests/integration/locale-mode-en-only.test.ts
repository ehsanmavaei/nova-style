import { describe, expect, it } from "vitest";
import { LocaleMode as PrismaLocaleMode } from "@prisma/client";
import { mergedName } from "@/server/content/entity-merge";
import { prisma } from "@/server/db/prisma";
import { invalidateLocaleModeCaches } from "@/server/settings/locale-mode";

describe.sequential("EN_ONLY store without FA translation rows", () => {
  it("reads product name from EN row via mergedName", async () => {
    const before = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    await prisma.storeSettings.update({
      where: { id: 1 },
      data: { localeMode: PrismaLocaleMode.EN_ONLY },
    });
    invalidateLocaleModeCaches();

  try {
      const bucket = {
        primary: { name: "English Only Name" },
      };
      const name = mergedName("en", bucket, "product", "Legacy Name", "en");
      expect(name).toBe("English Only Name");
    } finally {
      await prisma.storeSettings.update({
        where: { id: 1 },
        data: { localeMode: before?.localeMode ?? PrismaLocaleMode.BOTH },
      });
      invalidateLocaleModeCaches();
    }
  });
});