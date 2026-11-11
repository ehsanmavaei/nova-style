#!/usr/bin/env node
import { PrismaClient } from "@prisma/client";

const ORDER_NUMBER = process.env.CI_VERIFY_ORDER ?? "NOVA-2402";

async function main() {
  const prisma = new PrismaClient();
  try {
    const order = await prisma.order.findFirst({ where: { number: ORDER_NUMBER } });
    if (!order) {
      console.error(`ci-verify-seed: missing order ${ORDER_NUMBER}`);
      process.exit(1);
    }
    console.log(`ci-verify-seed: ok ${ORDER_NUMBER}`, order.id);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
