import { describe, expect, it } from "vitest";
import {
  findUnknownPlaceholders,
  renderSmsBody,
  samplePreviewVars,
} from "@/lib/sms/placeholders";
import { loadSmsTemplateBody } from "@/server/sms/load-body";
import { prisma } from "@/server/db/prisma";

describe("sms placeholders", () => {
  it("rejects unknown placeholders for OTP", () => {
    expect(findUnknownPlaceholders("OTP", "Hi {code} {foo}")).toEqual(["foo"]);
  });

  it("renders legacy number alias", () => {
    expect(
      renderSmsBody("Order {number}", { orderNumber: "99" }),
    ).toBe("Order 99");
  });

  it("sample preview fills event keys", () => {
    const vars = samplePreviewVars("ORDER_PLACED", "en");
    expect(vars.orderNumber).toBeTruthy();
    expect(vars.link).toContain("/en/");
  });

  it("falls back to FA when EN translation missing", async () => {
    const row = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "OTP" } });
    await prisma.smsTemplateTranslation.deleteMany({
      where: { templateId: row.id, locale: "en" },
    });
    const fa = await prisma.smsTemplateTranslation.findFirst({
      where: { templateId: row.id, locale: "fa" },
    });
    const loaded = await loadSmsTemplateBody("OTP", "en");
    expect(loaded?.body).toBe(fa?.body);
  });
});