import { CartStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { CheckoutError, createCheckoutOrder } from "@/server/checkout/create-order";

describe("concurrent checkout last item", () => {
  it("allows only one buyer to reserve the last unit", async () => {
    const province = await prisma.province.findFirst();
    const city = province
      ? await prisma.city.findFirst({ where: { provinceId: province.id } })
      : null;
    if (!province || !city) {
      throw new Error("geo_missing");
    }

    const product = await prisma.product.create({
      data: {
        name: "تست همزمان",
        slug: `concurrent-${Date.now()}`,
        normalizedName: "تست همزمان",
        primaryCategoryId: (await prisma.category.findFirstOrThrow()).id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        variants: { create: { sku: `CONC-${Date.now()}`, price: 100_000, onHand: 1, reserved: 0 } },
        categories: {
          create: {
            categoryId: (await prisma.category.findFirstOrThrow()).id,
          },
        },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0]!.id;

    async function customerWithCart(phone: string) {
      const customer = await prisma.customer.upsert({
        where: { phone },
        create: { phone },
        update: {},
      });
      const address = await prisma.address.create({
        data: {
          customerId: customer.id,
          title: "خانه",
          recipientName: "تست",
          phone,
          provinceId: province!.id,
          cityId: city!.id,
          line: "خیابان تست ۱",
        },
      });
      const cart = await prisma.cart.create({
        data: { customerId: customer.id, status: CartStatus.ACTIVE },
      });
      await prisma.cartItem.create({
        data: { cartId: cart.id, variantId, quantity: 1, savedForLater: false },
      });
      return { customer, address };
    }

    const a = await customerWithCart(`0912${String(Date.now()).slice(-7)}`);
    const b = await customerWithCart(`0913${String(Date.now()).slice(-7)}`);

    const quoteA = await buildCheckoutQuote(a.customer.id, a.address.id);
    const quoteB = await buildCheckoutQuote(b.customer.id, b.address.id);
    const inputA = {
      addressId: a.address.id,
      shippingMethodId: quoteA.selectedMethodId!,
      expectedGrandTotal: quoteA.grandTotal,
    };
    const inputB = {
      addressId: b.address.id,
      shippingMethodId: quoteB.selectedMethodId!,
      expectedGrandTotal: quoteB.grandTotal,
    };
    const results = await Promise.allSettled([
      createCheckoutOrder(a.customer.id, inputA),
      createCheckoutOrder(b.customer.id, inputB),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
    const fail = rejected[0];
    expect(fail?.status === "rejected" && fail.reason instanceof CheckoutError).toBe(true);
    if (fail?.status === "rejected") {
      expect((fail.reason as CheckoutError).code).toBe("out_of_stock");
    }

    await prisma.order.deleteMany({ where: { customerId: { in: [a.customer.id, b.customer.id] } } });
    await prisma.cart.deleteMany({ where: { customerId: { in: [a.customer.id, b.customer.id] } } });
    await prisma.address.deleteMany({ where: { id: { in: [a.address.id, b.address.id] } } });
    await prisma.stockReservation.deleteMany({ where: { variantId } });
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.productCategory.deleteMany({ where: { productId: product.id } });
    await prisma.product.delete({ where: { id: product.id } });
    await prisma.customer.deleteMany({ where: { id: { in: [a.customer.id, b.customer.id] } } });
  });
});
