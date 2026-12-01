import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { resolveSmsLocaleForOrder } from "@/server/sms/resolve-locale";

describe("resolveSmsLocaleForOrder", () => {
  it("prefers order.locale over customer preference", async () => {
    const customer = await prisma.customer.findFirstOrThrow();
    await prisma.customer.update({
      where: { id: customer.id },
      data: { preferredLocale: "fa" },
    });
    const order = await prisma.order.findFirstOrThrow();
    await prisma.order.update({
      where: { id: order.id },
      data: { locale: "en", customerId: customer.id },
    });
    const locale = await resolveSmsLocaleForOrder(order.id);
    expect(locale).toBe("en");
  });
});