import { CartStatus, ShopLocale } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";

describe("checkout EN locale snapshots", () => {
  it("persists EN product names when checkoutLocale is en", async () => {
    const product = await prisma.product.findFirst({
      where: { slug: "shomiz-linen-krem", deletedAt: null },
      include: { variants: { where: { deletedAt: null, isActive: true }, take: 1 } },
    });
    const province = await prisma.province.findFirst();
    const city = province
      ? await prisma.city.findFirst({ where: { provinceId: province.id } })
      : null;
    expect(product?.variants[0] && province && city).toBeTruthy();

    const phone = `0915${String(Date.now()).slice(-7)}`;
    const customer = await prisma.customer.create({
      data: { phone, preferredLocale: ShopLocale.en },
    });
    const address = await prisma.address.create({
      data: {
        customerId: customer.id,
        title: "Home",
        recipientName: "Test",
        phone,
        provinceId: province!.id,
        cityId: city!.id,
        line: "Test 1",
      },
    });
    const cart = await prisma.cart.create({
      data: { customerId: customer.id, status: CartStatus.ACTIVE },
    });
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        variantId: product!.variants[0]!.id,
        quantity: 1,
        savedForLater: false,
      },
    });

    const quote = await buildCheckoutQuote(customer.id, address.id, undefined, "en");
    const placed = await createCheckoutOrder(
      customer.id,
      {
        addressId: address.id,
        shippingMethodId: quote.selectedMethodId!,
        expectedGrandTotal: quote.grandTotal,
      },
      `it-locale-${Date.now()}`,
      "en",
    );

    const order = await prisma.order.findUnique({
      where: { id: placed.orderId },
      include: { items: true },
    });
    expect(order!.locale).toBe("en");
    expect(order!.items[0]!.productName.toLowerCase()).toContain("linen");
  });
});