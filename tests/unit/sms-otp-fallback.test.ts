import { describe, expect, it } from "vitest";
import { defaultOtpSmsTemplateFromCatalog } from "@/server/sms/otp-body";
import { resolveOtpSmsTemplateText } from "@/server/sms/otp-body";
import { prisma } from "@/server/db/prisma";
import { renderSmsBody } from "@/lib/sms/placeholders";
import { sendOtpFromTemplate } from "@/server/sms/send-otp";
import { vi } from "vitest";

describe("OTP SMS fallback", () => {
  it("catalog defaults include placeholders", () => {
    const fa = defaultOtpSmsTemplateFromCatalog("fa");
    const en = defaultOtpSmsTemplateFromCatalog("en");
    expect(fa).toContain("{code}");
    expect(fa).toContain("{storeName}");
    expect(en).toContain("{code}");
    expect(en).not.toMatch(/[\u0600-\u06FF]/);
  });

  it("resolve uses FA when EN translation missing", async () => {
    const row = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "OTP" } });
    const customFa = "FA-ONLY-OTP {code}";
    await prisma.smsTemplate.update({ where: { id: row.id }, data: { body: customFa, isActive: true } });
    await prisma.smsTemplateTranslation.upsert({
      where: { templateId_locale: { templateId: row.id, locale: "fa" } },
      create: { templateId: row.id, locale: "fa", body: customFa },
      update: { body: customFa },
    });
    await prisma.smsTemplateTranslation.deleteMany({
      where: { templateId: row.id, locale: "en" },
    });
    const text = await resolveOtpSmsTemplateText("en");
    expect(text).toBe(customFa);
  });

  it("sendOtp succeeds when OTP template row is deleted", async () => {
    const row = await prisma.smsTemplate.findUnique({ where: { event: "OTP" } });
    if (row) {
      await prisma.smsTemplate.delete({ where: { id: row.id } });
    }
    const smsSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await sendOtpFromTemplate("09121111111", "123456", "fa");
    expect(result.ok).toBe(true);
    const line = smsSpy.mock.calls.map((c) => c.join(" ")).find((s) => s.includes("[dev SMS]"));
    expect(line).toBeTruthy();
    expect(renderSmsBody(defaultOtpSmsTemplateFromCatalog("fa"), { code: "1", storeName: "X" })).toBeTruthy();
    smsSpy.mockRestore();
    const { syncSmsTemplates } = await import("@/server/sms/sync-sms-templates");
    await syncSmsTemplates(prisma);
  });

  it("sendOtp succeeds when template is inactive", async () => {
    const row = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "OTP" } });
    await prisma.smsTemplate.update({ where: { id: row.id }, data: { isActive: false } });
    const result = await sendOtpFromTemplate("09122222222", "654321", "en");
    expect(result.ok).toBe(true);
    await prisma.smsTemplate.update({ where: { id: row.id }, data: { isActive: true } });
  });
});