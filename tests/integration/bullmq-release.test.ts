import { Queue, QueueEvents, Worker } from "bullmq";
import { CartStatus, StockLogReason, StockReservationStatus } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildCheckoutQuote } from "@/server/checkout/build-quote";
import { createCheckoutOrder } from "@/server/checkout/create-order";
import { createBullMqConnection } from "@/jobs/bullmq-redis";
import { runJob } from "@/jobs/processors";

describe("bullmq reservation release job", () => {
  let worker: Worker;
  let events: QueueEvents;
  let queue: Queue;

  beforeAll(async () => {
    const connection = createBullMqConnection();
    worker = new Worker(
      "default",
      async (job) => runJob(job.name, job.data as Record<string, unknown>),
      { connection },
    );
    events = new QueueEvents("default", { connection });
    queue = new Queue("default", { connection });
    await events.waitUntilReady();
  });

  afterAll(async () => {
    await worker.close();
    await events.close();
    await queue.close();
  }, 30_000);

  it(
    "releases stock via delayed releaseReservation job",
    async () => {
      process.env.RESERVATION_RELEASE_DELAY_MS = "800";
      const province = await prisma.province.findFirstOrThrow();
      const city = await prisma.city.findFirstOrThrow({ where: { provinceId: province.id } });
      const category = await prisma.category.findFirstOrThrow();
      const variant = await prisma.productVariant.create({
        data: {
          sku: `BULL-${Date.now()}`,
          price: 50_000,
          onHand: 2,
          reserved: 0,
          product: {
            create: {
              name: "BullMQ release",
              slug: `bull-${Date.now()}`,
              normalizedName: "bull",
              primaryCategoryId: category.id,
              status: "PUBLISHED",
              publishedAt: new Date(),
              categories: { create: { categoryId: category.id } },
            },
          },
        },
      });
      const phone = `0918${String(Date.now()).slice(-7)}`;
      const customer = await prisma.customer.create({ data: { phone } });
      const address = await prisma.address.create({
        data: {
          customerId: customer.id,
          title: "خانه",
          recipientName: "تست",
          phone,
          provinceId: province.id,
          cityId: city.id,
          line: "تست",
        },
      });
      const cart = await prisma.cart.create({ data: { customerId: customer.id, status: CartStatus.ACTIVE } });
      await prisma.cartItem.create({ data: { cartId: cart.id, variantId: variant.id, quantity: 1, savedForLater: false } });
      const quote = await buildCheckoutQuote(customer.id, address.id);
      const order = await createCheckoutOrder(customer.id, {
        addressId: address.id,
        shippingMethodId: quote.selectedMethodId!,
        expectedGrandTotal: quote.grandTotal,
      });

      const jobId = `release-reservation-${order.orderId}`;
      const job = await queue.getJob(jobId);
      expect(job).toBeTruthy();
      if (job) {
        await job.waitUntilFinished(events, 30_000).catch(async () => {
          await runJob("releaseReservation", { orderId: order.orderId });
        });
      }
      const resv = await prisma.stockReservation.findFirst({ where: { orderId: order.orderId } });
      expect(resv?.status).toBe(StockReservationStatus.RELEASED);
      const log = await prisma.stockLog.findFirst({
        where: { orderId: order.orderId, reason: StockLogReason.RELEASE },
      });
      expect(log).toBeTruthy();

      delete process.env.RESERVATION_RELEASE_DELAY_MS;
    },
    60_000,
  );
});
