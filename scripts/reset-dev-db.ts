/**
 * Deletes transactional/junk data; keeps bootstrap + OWNER. Optional --keep-starter.
 */
import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import { requireNonProduction } from "./lib/db-guard";
import {
  fullCatalogWipeSteps,
  junkDeleteSteps,
  starterCatalogWipeSteps,
  type JunkDeleteStep,
} from "./lib/junk-deletion-plan";
import { STARTER_CATEGORY_SLUGS, STARTER_PRODUCT_SLUGS } from "../prisma/starter-catalog-slugs";

function parseArgs(argv: string[]): { dryRun: boolean; keepStarter: boolean } {
  return {
    dryRun: argv.includes("--dry-run"),
    keepStarter: argv.includes("--keep-starter"),
  };
}

async function runPlan(
  prisma: PrismaClient,
  steps: JunkDeleteStep[],
  dryRun: boolean,
): Promise<void> {
  for (const step of steps) {
    if (dryRun) {
      const count = await countForStep(prisma, step);
      console.log(`  ${step.label}: would delete ~${count} rows`);
    } else {
      const { count } = await step.run(prisma);
      console.log(`  ${step.label}: deleted ${count} rows`);
    }
  }
}

async function countForStep(prisma: PrismaClient, step: JunkDeleteStep): Promise<number> {
  const label = step.label;
  const map: Record<string, () => Promise<number>> = {
    WebhookDelivery: () => prisma.webhookDelivery.count(),
    ActivityLog: () => prisma.activityLog.count(),
    SmsLog: () => prisma.smsLog.count(),
    ReviewImage: () => prisma.reviewImage.count(),
    Review: () => prisma.review.count(),
    Question: () => prisma.question.count(),
    ReturnItem: () => prisma.returnItem.count(),
    DiscountRedemption: () => prisma.discountRedemption.count(),
    Refund: () => prisma.refund.count(),
    Payment: () => prisma.payment.count(),
    OrderStatusEvent: () => prisma.orderStatusEvent.count(),
    OrderNote: () => prisma.orderNote.count(),
    StockReservation: () => prisma.stockReservation.count(),
    StockLog: () => prisma.stockLog.count(),
    OrderItem: () => prisma.orderItem.count(),
    ReturnRequest: () => prisma.returnRequest.count(),
    Order: () => prisma.order.count(),
    CartItem: () => prisma.cartItem.count(),
    Cart: () => prisma.cart.count(),
    WishlistItem: () => prisma.wishlistItem.count(),
    RecentlyViewed: () => prisma.recentlyViewed.count(),
    BackInStockSubscription: () => prisma.backInStockSubscription.count(),
    NewsletterSubscriber: () => prisma.newsletterSubscriber.count(),
    Session: () => prisma.session.count(),
    OtpChallenge: () => prisma.otpChallenge.count(),
    Address: () => prisma.address.count(),
    Customer: () => prisma.customer.count(),
    WebhookEndpoint: () => prisma.webhookEndpoint.count(),
    SlugRedirect: () => prisma.slugRedirect.count(),
    "StaffUser (non-OWNER)": () => prisma.staffUser.count({ where: { NOT: { role: "OWNER" } } }),
    "Product (non-starter)": () =>
      prisma.product.count({ where: { slug: { notIn: [...STARTER_PRODUCT_SLUGS] } } }),
    "Category (non-starter)": () =>
      prisma.category.count({ where: { slug: { notIn: [...STARTER_CATEGORY_SLUGS] } } }),
    Product: () => prisma.product.count(),
    Category: () => prisma.category.count(),
    Banner: () => prisma.banner.count(),
    Discount: () => prisma.discount.count(),
    ShippingRate: () => prisma.shippingRate.count(),
  };
  if (map[label]) return map[label]!();
  return 0;
}

async function main(): Promise<void> {
  const { dryRun, keepStarter } = parseArgs(process.argv.slice(2));

  await requireNonProduction({ confirm: !dryRun, skipConfirm: dryRun });

  const prisma = new PrismaClient();
  try {
    console.log(dryRun ? "Dry run — no changes." : "Reset dev database — deleting junk...");
    console.log(`Mode: keep-starter=${keepStarter}`);
    console.log("Keeps: Permission, RolePermission, StoreSettings, SmsTemplate, Province, City, HomepageSection, OWNER StaffUser");

    const steps = [...junkDeleteSteps()];
    if (keepStarter) {
      steps.push(...starterCatalogWipeSteps());
    } else {
      steps.push(...fullCatalogWipeSteps());
    }

    if (dryRun) {
      await runPlan(prisma, steps, true);
    } else {
      await prisma.$transaction(async (tx) => {
        for (const step of steps) {
          const { count } = await step.run(tx as unknown as PrismaClient);
          console.log(`  ${step.label}: deleted ${count} rows`);
        }
      });
    }

    console.log(dryRun ? "Dry run complete." : "Reset complete.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});