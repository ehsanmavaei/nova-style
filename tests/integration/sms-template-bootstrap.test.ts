import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { syncSmsTemplates } from "@/server/sms/sync-sms-templates";
import { requestCustomerOtp } from "@/server/auth/otp";

describe.sequential("sms template production bootstrap", () => {
  it("preserves legacy bodies and backfills missing FA rows", async () => {
    const legacyBody = "سفارش قدیمی {number} ثبت شد.";
    let row = await prisma.smsTemplate.findUnique({ where: { event: "ORDER_PLACED" } });
    if (!row) {
      row = await prisma.smsTemplate.create({
        data: { event: "ORDER_PLACED", body: legacyBody, isActive: true },
      });
    } else {
      await prisma.smsTemplate.update({
        where: { id: row.id },
        data: { body: legacyBody },
      });
    }
    await prisma.smsTemplateTranslation.deleteMany({ where: { templateId: row.id } });

    const before = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "ORDER_PLACED" } });
    expect(before.body).toBe(legacyBody);

    await syncSmsTemplates(prisma);

    const after = await prisma.smsTemplate.findUniqueOrThrow({
      where: { event: "ORDER_PLACED" },
      include: { translations: true },
    });
    expect(after.body).toBe(legacyBody);
    const fa = after.translations.find((t) => t.locale === "fa");
    expect(fa?.body).toBe(legacyBody);
  });

  it("inserts missing OTP template without breaking OTP send", async () => {
    const existing = await prisma.smsTemplate.findUnique({ where: { event: "OTP" } });
    if (existing) {
      await prisma.smsTemplate.delete({ where: { id: existing.id } });
    }
    await syncSmsTemplates(prisma);
    const otp = await prisma.smsTemplate.findUnique({
      where: { event: "OTP" },
      include: { translations: true },
    });
    expect(otp).toBeTruthy();
    expect(otp!.translations.some((t) => t.locale === "fa")).toBe(true);

    const smsSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const phone = `0910${String(Date.now()).slice(-7)}`;
    const result = await requestCustomerOtp(phone, null, "fa");
    expect(result.ok).toBe(true);
    expect(smsSpy.mock.calls.some((c) => String(c.join(" ")).includes("[dev SMS]"))).toBe(true);
    smsSpy.mockRestore();
  });
});