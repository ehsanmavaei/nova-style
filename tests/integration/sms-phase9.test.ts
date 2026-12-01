import { CartStatus, ShopLocale } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { requestCustomerOtp } from "@/server/auth/otp";
import { findUnknownPlaceholders } from "@/lib/sms/placeholders";

describe.sequential("sms phase 9 (live db)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("OTP uses EN template when EN body exists", async () => {
    const row = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "OTP" } });
    await prisma.smsTemplateTranslation.upsert({
      where: { templateId_locale: { templateId: row.id, locale: "en" } },
      create: {
        templateId: row.id,
        locale: "en",
        body: "EN test code {code} for {storeName}",
      },
      update: { body: "EN test code {code} for {storeName}" },
    });
    const smsSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const customer = await prisma.customer.findFirstOrThrow();
    await requestCustomerOtp(customer.phone, null, "en");
    const line = smsSpy.mock.calls.map((c) => c.join(" ")).find((s) => s.includes("EN test code"));
    expect(line).toBeTruthy();
    smsSpy.mockRestore();
  });

  it("order placed SMS uses en link when checkout locale is en", async () => {
    const product = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        variants: { some: { deletedAt: null, isActive: true, onHand: { gt: 5 } } },
      },
      include: {
        variants: {
          where: { deletedAt: null, isActive: true, onHand: { gt: 5 } },
          take: 1,
          orderBy: { onHand: "desc" },
        },
      },
    });
    expect(product?.variants[0]).toBeTruthy();
    const province = await prisma.province.findFirstOrThrow();
    const city = await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } });
    const phone = `0914${String(Date.now()).slice(-7)}`;
    const customer = await prisma.customer.create({ data: { phone } });
    const address = await prisma.address.create({
      data: {
        customerId: customer.id,
        title: "Home",
        recipientName: "Test",
        phone,
        provinceId: province.id,
        cityId: city.id,
        line: "Test",
      },
    });
    const cart = await prisma.cart.create({ data: { customerId: customer.id, status: CartStatus.ACTIVE } });
    await prisma.cartItem.create({
      data: { cartId: cart.id, variantId: product!.variants[0]!.id, quantity: 1, savedForLater: false },
    });
    await prisma.storeSettings.update({ where: { id: 1 }, data: { defaultLocale: ShopLocale.fa } });
  const placedTpl = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "ORDER_PLACED" } });
  await prisma.smsTemplateTranslation.upsert({
    where: { templateId_locale: { templateId: placedTpl.id, locale: "en" } },
    create: {
      templateId: placedTpl.id,
      locale: "en",
      body: "Order {orderNumber} placed. {link}",
    },
    update: { body: "Order {orderNumber} placed. {link}" },
  });
    const quote = await buildCheckoutQuote(customer.id, address.id, undefined, "en");
    const smsSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    await createCheckoutOrder(
      customer.id,
      {
        addressId: address.id,
        shippingMethodId: quote.selectedMethodId!,
        expectedGrandTotal: quote.grandTotal,
      },
      `sms9-${Date.now()}`,
      "en",
    );
    const line = smsSpy.mock.calls.map((c) => c.join(" ")).find((s) => s.includes("/en/account/orders"));
    expect(line).toBeTruthy();
    smsSpy.mockRestore();
  });

  it("unknown placeholder list is stable for admin validation", () => {
    expect(findUnknownPlaceholders("OTP", "{bad}")).toEqual(["bad"]);
  });
});