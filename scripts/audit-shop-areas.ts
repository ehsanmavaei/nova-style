/**
 * Read-only shop content audit (SELECT only).
 */
import "dotenv/config";

import { PrismaClient, ProductStatus } from "@prisma/client";
import { parseDatabaseUrl, formatDatabaseTarget } from "./lib/parse-database-url";

type Row = { area: string; count: string; issues: string };

function push(rows: Row[], area: string, count: number, issues: string[]) {
  rows.push({
    area,
    count: String(count),
    issues: issues.length ? issues.join("; ") : "—",
  });
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL required");
  console.log(`Target: ${formatDatabaseTarget(parseDatabaseUrl(url))}\n`);

  const prisma = new PrismaClient();
  const rows: Row[] = [];

  try {
    const gender = await prisma.category.count({
      where: { showInHomeCards: true, deletedAt: null, isActive: true },
    });
    const strip = await prisma.category.count({
      where: { showInHomeStripWhenEmpty: true, deletedAt: null, isActive: true },
    });
    const junkCat = await prisma.category.count({
      where: {
        deletedAt: null,
        OR: [
          {
            slug: {
              in: ["red", "sample-women", "sample-men", "sample-accessories", "digital", "khane", "poshak", "namune"],
            },
          },
          { name: { contains: "نمونه" } },
          { slug: { startsWith: "sample-" } },
        ],
      },
    });
    const catIssues: string[] = [];
    if (gender < 3) catIssues.push(`gender cards need 3, have ${gender}`);
    if (strip < 7) catIssues.push(`icon strip need 7, have ${strip}`);
    if (junkCat > 0) catIssues.push(`${junkCat} junk/test categories`);
    push(rows, "Categories (gender cards)", gender, catIssues.filter((i) => i.includes("gender")));
    push(rows, "Categories (icon strip)", strip, catIssues.filter((i) => i.includes("strip") || i.includes("junk")));

    const brands = await prisma.brand.count({ where: { deletedAt: null, isActive: true } });
    const brandNoLogo = await prisma.brand.count({
      where: { deletedAt: null, isActive: true, logoKey: null },
    });
    push(rows, "Brands", brands, brands < 4 ? [`want 4, have ${brands}`] : brandNoLogo ? [`${brandNoLogo} without logo`] : []);

    const attrs = await prisma.attribute.count();
    const attrIssues: string[] = [];
    for (const slug of ["color", "size"]) {
      const a = await prisma.attribute.findUnique({ where: { slug } });
      if (!a) attrIssues.push(`missing ${slug}`);
      else {
        const vals = await prisma.attributeValue.count({ where: { attributeId: a.id } });
        if (vals < 2) attrIssues.push(`${slug} values=${vals}`);
      }
    }
    push(rows, "Attributes (color, size)", attrs, attrIssues);

    const tags = await prisma.tag.count();
    push(rows, "Tags", tags, tags === 0 ? ["empty"] : []);

    const EXPECT_PRODUCTS = 14;
    const products = await prisma.product.count({ where: { deletedAt: null } });
    const published = await prisma.product.count({
      where: { deletedAt: null, status: ProductStatus.PUBLISHED },
    });
    const sampleNamed = await prisma.product.count({
      where: {
        deletedAt: null,
        OR: [{ slug: { startsWith: "sample-" } }, { name: { contains: "نمونه" } }, { name: { contains: "تست" } }],
      },
    });
    const noImg = await prisma.product.count({
      where: { deletedAt: null, images: { none: {} } },
    });
    const featured = await prisma.product.count({ where: { deletedAt: null, isFeatured: true } });
    const onSale = await prisma.productVariant.count({
      where: { deletedAt: null, salePrice: { not: null } },
    });
    const prodIssues: string[] = [];
    if (products < EXPECT_PRODUCTS) prodIssues.push(`want ${EXPECT_PRODUCTS} starter, have ${products} (${published} published)`);
    if (sampleNamed > 0) prodIssues.push(`${sampleNamed} test/sample-named`);
    if (noImg > 0) prodIssues.push(`${noImg} without images`);
    if (featured < 4) prodIssues.push(`featured ${featured}/4`);
    if (onSale < 4) prodIssues.push(`on-sale variants ${onSale}`);
    push(rows, "Products (catalog)", products, prodIssues);

    const banners = await prisma.banner.count({ where: { isActive: true } });
    const bannerBad = await prisma.banner.count({
      where: {
        isActive: true,
        OR: [{ title: { contains: "sample" } }, { title: { contains: "نمونه" } }, { title: { startsWith: "[" } }],
      },
    });
    push(rows, "Banners", banners, banners < 2 ? ["want 2 hero"] : bannerBad ? [`${bannerBad} test titles`] : []);

    const headerMenu = await prisma.menu.count({ where: { location: "HEADER" } });
    const footerMenu = await prisma.menu.count({ where: { location: "FOOTER" } });
    const menuItems = await prisma.menuItem.count();
    const menuBad = await prisma.menu.count({
      where: { name: { contains: "نمونه" } },
    });
    push(
      rows,
      "Menus (header/footer)",
      menuItems,
      [
        headerMenu === 0 ? "no header menu" : "",
        footerMenu === 0 ? "no footer menu" : "",
        menuBad > 0 ? `${menuBad} test menu names` : "",
      ].filter(Boolean),
    );

    const pages = await prisma.page.count({ where: { isPublished: true } });
    push(rows, "Pages", pages, pages < 5 ? [`published ${pages}/5+`] : []);

    const faqs = await prisma.faq.count({ where: { isPublished: true } });
    const faqBad = await prisma.faq.count({ where: { question: { contains: "[sample]" } } });
    push(rows, "FAQ", faqs, faqs < 6 ? [`have ${faqs}/6`] : faqBad ? ["old sample FAQs"] : []);

    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    const setIssues: string[] = [];
    if (!settings) setIssues.push("missing id=1");
    else {
      if (settings.paymentTestMode) setIssues.push("paymentTestMode=true");
      if (settings.storeName.includes("Nova") || settings.storeName.includes("نوا"))
        setIssues.push("nova branding in storeName");
    }
    push(rows, "Store settings", settings ? 1 : 0, setIssues);

    const methods = await prisma.shippingMethod.count({ where: { isActive: true } });
    const zones = await prisma.shippingZone.count({ where: { isActive: true } });
    const rates = await prisma.shippingRate.count();
    const shipIssues: string[] = [];
    if (methods < 1) shipIssues.push("no shipping method");
    if (zones < 1) shipIssues.push("no zone");
    if (rates < 1) shipIssues.push("no rates");
    push(rows, "Shipping (method/zone/rates)", rates, shipIssues);

    const discounts = await prisma.discount.count({ where: { isActive: true } });
    push(rows, "Discounts", discounts, discounts < 1 ? ["no active code"] : []);

    const sections = await prisma.homepageSection.count();
    push(rows, "Homepage sections", sections, sections < 9 ? [`have ${sections}/9 types`] : []);

    const sms = await prisma.smsTemplate.count({ where: { isActive: true } });
    push(rows, "SMS templates", sms, sms < 9 ? [`have ${sms}`] : []);

    const reviews = await prisma.review.count();
    const questions = await prisma.question.count();
    push(
      rows,
      "Reviews & Q&A",
      reviews + questions,
      [
        reviews < 3 ? `reviews ${reviews}/3` : "",
        questions < 2 ? `questions ${questions}/2` : "",
      ].filter(Boolean),
    );

    console.log("| Area | Rows | Issues |");
    console.log("|------|------|--------|");
    for (const r of rows) {
      console.log(`| ${r.area} | ${r.count} | ${r.issues} |`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});