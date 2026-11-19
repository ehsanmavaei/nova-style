#!/usr/bin/env node
import { PrismaClient } from "@prisma/client";

const EXPECT_PERMISSIONS = 29;
const EXPECT_PRODUCTS = 14;
const EXPECT_GENDER_CARDS = 3;
const EXPECT_STRIP_CATEGORIES = 7;
const EXPECT_BANNERS = 2;

async function main() {
  const prisma = new PrismaClient();
  try {
    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      console.error("ci-verify-seed: missing StoreSettings id=1");
      process.exit(1);
    }

    const owner = await prisma.staffUser.findFirst({ where: { role: "OWNER", deletedAt: null } });
    if (!owner) {
      console.error("ci-verify-seed: missing OWNER staff user");
      process.exit(1);
    }

    const permCount = await prisma.permission.count();
    if (permCount < EXPECT_PERMISSIONS) {
      console.error(`ci-verify-seed: expected >=${EXPECT_PERMISSIONS} permissions, got ${permCount}`);
      process.exit(1);
    }

    const products = await prisma.product.count({ where: { deletedAt: null, status: "PUBLISHED" } });
    if (products < EXPECT_PRODUCTS) {
      console.error(`ci-verify-seed: expected >=${EXPECT_PRODUCTS} products, got ${products}`);
      process.exit(1);
    }

    const withImages = await prisma.product.count({
      where: { deletedAt: null, images: { some: {} } },
    });
    if (withImages < EXPECT_PRODUCTS) {
      console.error(`ci-verify-seed: expected products with images >=${EXPECT_PRODUCTS}, got ${withImages}`);
      process.exit(1);
    }

    const genderCards = await prisma.category.count({
      where: { showInHomeCards: true, deletedAt: null, isActive: true },
    });
    if (genderCards < EXPECT_GENDER_CARDS) {
      console.error(`ci-verify-seed: gender cards ${genderCards}/${EXPECT_GENDER_CARDS}`);
      process.exit(1);
    }

    const stripCats = await prisma.category.count({
      where: { showInHomeStripWhenEmpty: true, deletedAt: null, isActive: true },
    });
    if (stripCats < EXPECT_STRIP_CATEGORIES) {
      console.error(`ci-verify-seed: strip categories ${stripCats}/${EXPECT_STRIP_CATEGORIES}`);
      process.exit(1);
    }

    const banners = await prisma.banner.count({ where: { isActive: true } });
    if (banners < EXPECT_BANNERS) {
      console.error(`ci-verify-seed: banners ${banners}/${EXPECT_BANNERS}`);
      process.exit(1);
    }

    const rates = await prisma.shippingRate.count();
    const methods = await prisma.shippingMethod.count({ where: { isActive: true } });
    if (methods < 1 || rates < 1) {
      console.error(`ci-verify-seed: shipping method/rate missing (methods=${methods}, rates=${rates})`);
      process.exit(1);
    }

    console.log("ci-verify-seed: ok (bootstrap + starter catalog)");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});