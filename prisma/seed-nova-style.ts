import {
  BannerPlacement,
  DiscountAppliesTo,
  DiscountKind,
  HomepageSectionType,
  MenuLocation,
  OrderStatus,
  PrismaClient,
  ProductStatus,
  QuestionStatus,
  ReviewStatus,
  ShippingProvider,
  ShippingRateBasis,
} from "@prisma/client";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalizeProductSearchName } from "../src/lib/persian/normalize-text";
import { deleteObject, listObjects } from "../src/lib/storage";
import { ciSeedSkipsS3Upload } from "../src/server/storage/image-pipeline";
import {
  EXTRA_CROP_POOL,
  GENDER_CUTOUTS,
  PRODUCT_CROPS,
  storeGenderCutoutImage,
  storeHeroBannerImage,
  storeReferenceProductImage,
} from "./nova-reference-images";

const FORBIDDEN =
  /دیجیتال|خانه و آشپزخانه|هدفون|پاوربانک|قابلمه|کامیسول ناموجود|شال کلاسیک|برند نمونه|فروشگاه نمونه|کالای دیجیتال|پوشاک قدیمی/i;

const CLOTHING_SLUGS = new Set([
  "lebas-zanane",
  "lebas-mardane",
  "lebas-bachegane",
  "tshirt",
  "shirt",
  "pants",
  "jacket",
  "skirt",
  "accessory",
]);

const BRAND_SLUGS = ["nova-style", "mahna", "blunil", "arian-mode"] as const;

async function purgeLegacyProductMedia(): Promise<void> {
  if (ciSeedSkipsS3Upload()) return;
  for (const folder of ["nova-ref", "nova-stock", "nova-seed"]) {
    const objects = await listObjects(`${folder}/`);
    for (const obj of objects) {
      await deleteObject(obj.key);
    }
  }
}

export async function purgeNonClothingCatalog(prisma: PrismaClient): Promise<void> {
  const legacySlugs = ["poshak", "kafsh", "aksesuar", "khane", "digital", "namune"];
  const legacyCats = await prisma.category.findMany({
    where: { OR: [{ slug: { in: legacySlugs } }, { name: { contains: "دیجیتال" } }, { name: { contains: "خانه و آشپزخانه" } }] },
    select: { id: true },
  });
  const legacyCatIds = legacyCats.map((c) => c.id);
  const legacyProducts = await prisma.product.findMany({
    where: {
      OR: [
        { slug: { in: ["pirahan-mardane", "shal-klasik", "kamisol-namojud"] } },
        { primaryCategoryId: { in: legacyCatIds } },
        { name: { contains: "هدفون" } },
        { name: { contains: "پاوربانک" } },
      ],
    },
    select: { id: true },
  });
  const legacyProductIds = legacyProducts.map((p) => p.id);

  if (legacyProductIds.length) {
    await prisma.wishlistItem.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.review.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.question.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.cartItem.deleteMany({ where: { variant: { productId: { in: legacyProductIds } } } });
    await prisma.stockReservation.deleteMany({ where: { variant: { productId: { in: legacyProductIds } } } });
    await prisma.stockLog.deleteMany({ where: { variant: { productId: { in: legacyProductIds } } } });
    await prisma.backInStockSubscription.deleteMany({ where: { variant: { productId: { in: legacyProductIds } } } });
    await prisma.orderItem.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.productVariant.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.productImage.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.productSpec.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.productTag.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.productCategory.deleteMany({ where: { productId: { in: legacyProductIds } } });
    await prisma.product.deleteMany({ where: { id: { in: legacyProductIds } } });
  }

  await prisma.order.deleteMany({ where: { number: { startsWith: "DEMO-" } } });
  await prisma.brand.updateMany({ where: { slug: "namune" }, data: { deletedAt: new Date(), isActive: false } });
  await prisma.category.updateMany({
    where: { slug: { in: legacySlugs } },
    data: { deletedAt: new Date(), isActive: false },
  });
  await prisma.discount.deleteMany({ where: { code: "WELCOME10" } });
  await prisma.faq.deleteMany({ where: { question: { contains: "کد تخفیف" } } });
  await prisma.banner.deleteMany({ where: { title: { contains: "دیجیتال" } } });
}

async function assertClothingOnly(prisma: PrismaClient, productSlugs: Set<string>) {
  const samples = await Promise.all([
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, select: { slug: true, name: true } }),
    prisma.product.findMany({ where: { deletedAt: null }, select: { slug: true, name: true, shortDescription: true } }),
    prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, select: { slug: true, name: true } }),
    prisma.faq.findMany({ select: { question: true, answer: true } }),
    prisma.page.findMany({ select: { slug: true, title: true, body: true } }),
  ]);
  const legacySlugHit = samples[0]!.find((r) => !CLOTHING_SLUGS.has(r.slug));
  if (legacySlugHit) throw new Error(`Non-clothing category slug: ${legacySlugHit.slug}`);
  const badProduct = samples[1]!.find((r) => !productSlugs.has(r.slug));
  if (badProduct) throw new Error(`Stray product slug: ${badProduct.slug}`);
  const textFields = samples.flatMap((group) =>
    group.flatMap((row) =>
      Object.entries(row)
        .filter(([key]) => key !== "slug")
        .map(([, v]) => v)
        .filter((v): v is string => typeof v === "string"),
    ),
  );
  const hit = textFields.find((t) => FORBIDDEN.test(t));
  if (hit) throw new Error(`Non-clothing text residue: ${hit.slice(0, 120)}`);
  const badCats = samples[0]!.filter((c) => !CLOTHING_SLUGS.has(c.slug));
  if (badCats.length) throw new Error(`Unexpected categories: ${badCats.map((c) => c.slug).join(", ")}`);
  console.info(`[nova-seed] clothing-only OK — ${samples[1]!.length} products, ${samples[0]!.length} categories`);
}

type ProductDef = {
  name: string;
  slug: string;
  typeCat: string;
  genderCat: string;
  brand: (typeof BRAND_SLUGS)[number];
  price: number;
  salePrice?: number;
  featured?: boolean;
  allowBackorder?: boolean;
  gallery?: number;
  specs: { name: string; value: string }[];
  tags: string[];
  description: string;
};

export async function seedNovaStyle(prisma: PrismaClient): Promise<void> {
  await purgeNonClothingCatalog(prisma);
  await purgeLegacyProductMedia();

  await prisma.storeSettings.update({
    where: { id: 1 },
    data: {
      storeName: "فروشگاه نوا استایل | Nova Style",
      address: "اصفهان - میدان انقلاب|شنبه تا پنجشنبه از ساعت ۹ صبح الی ۱۷",
      supportPhone: "031-6193030",
      primaryColor: "#111d3e",
      accentColor: "#5b6489",
      radius: "1rem",
      defaultSeoTitle: "فروشگاه پوشاک نوا استایل",
      defaultSeoDescription: "خرید آنلاین پوشاک زنانه، مردانه و بچگانه؛ مد روز، ارسال سریع و پشتیبانی نوا استایل.",
      instagram: "Nova.style.shop",
      telegram: "NovaStyleShop",
    },
  });

  const smsBodies: Record<string, string> = {
    ORDER_PLACED: "سفارش پوشاک {number} در نوا استایل ثبت شد.",
    BACK_IN_STOCK: "«{product}» دوباره موجود شد — نوا استایل",
    OWNER_NEW_ORDER: "سفارش جدید پوشاک {number}",
  };
  for (const [event, body] of Object.entries(smsBodies)) {
    await prisma.smsTemplate.updateMany({ where: { event }, data: { body } });
  }

  const orderTypes: HomepageSectionType[] = [
    HomepageSectionType.BANNER,
    HomepageSectionType.CATEGORIES,
    HomepageSectionType.TRUST,
    HomepageSectionType.NEW_ARRIVALS,
    HomepageSectionType.DISCOUNTED,
    HomepageSectionType.SOCIAL,
  ];
  const hidden: HomepageSectionType[] = [
    HomepageSectionType.FEATURED,
    HomepageSectionType.BESTSELLERS,
    HomepageSectionType.BRANDS,
    HomepageSectionType.NEWSLETTER,
  ];
  for (let i = 0; i < orderTypes.length; i++) {
    const type = orderTypes[i]!;
    const row = await prisma.homepageSection.findFirst({ where: { type } });
    if (row) await prisma.homepageSection.update({ where: { id: row.id }, data: { sortOrder: i, isVisible: true } });
    else await prisma.homepageSection.create({ data: { type, sortOrder: i, isVisible: true, config: {} } });
  }
  for (const type of hidden) {
    const row = await prisma.homepageSection.findFirst({ where: { type } });
    if (row) await prisma.homepageSection.update({ where: { id: row.id }, data: { isVisible: false } });
  }

  const brands: Record<string, string> = {};
  for (const [slug, name] of [
    ["nova-style", "Nova Style"],
    ["mahna", "محنا"],
    ["blunil", "بلونیل"],
    ["arian-mode", "آریان مد"],
  ] as const) {
    const b = await prisma.brand.upsert({
      where: { slug },
      create: { name, slug, isActive: true, description: "برند پوشاک نوا استایل" },
      update: { name, deletedAt: null, isActive: true },
    });
    brands[slug] = b.id;
  }

  const colorAttr = await prisma.attribute.upsert({
    where: { slug: "color" },
    create: { name: "رنگ", slug: "color", sortOrder: 0 },
    update: {},
  });
  const sizeAttr = await prisma.attribute.upsert({
    where: { slug: "size" },
    create: { name: "سایز", slug: "size", sortOrder: 1 },
    update: {},
  });
  const colors = [
    { slug: "cream", value: "کرم", hex: "#f5f0e6" },
    { slug: "navy", value: "سرمه‌ای", hex: "#111d3e" },
    { slug: "black", value: "مشکی", hex: "#111827" },
    { slug: "gray", value: "طوسی", hex: "#9ca3af" },
    { slug: "denim", value: "جین", hex: "#5b7c99" },
  ];
  const sizes = [
    { slug: "s", value: "S" },
    { slug: "m", value: "M" },
    { slug: "l", value: "L" },
    { slug: "xl", value: "XL" },
    { slug: "age-4-6", value: "۴-۶ سال" },
    { slug: "age-7-9", value: "۷-۹ سال" },
  ];
  const colorIds: Record<string, string> = {};
  for (const c of colors) {
    const v = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: colorAttr.id, slug: c.slug } },
      create: { attributeId: colorAttr.id, value: c.value, slug: c.slug, colorHex: c.hex },
      update: { value: c.value },
    });
    colorIds[c.slug] = v.id;
  }
  const sizeIds: Record<string, string> = {};
  for (const s of sizes) {
    const v = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: sizeAttr.id, slug: s.slug } },
      create: { attributeId: sizeAttr.id, value: s.value, slug: s.slug },
      update: { value: s.value },
    });
    sizeIds[s.slug] = v.id;
  }

  const categories: Record<string, string> = {};
  const genderDefs = [
    { slug: "lebas-zanane", name: "لباس زنانه", sort: 0 },
    { slug: "lebas-mardane", name: "لباس مردانه", sort: 1 },
    { slug: "lebas-bachegane", name: "لباس بچگانه", sort: 2 },
  ];
  for (const g of genderDefs) {
    const keys = await storeGenderCutoutImage(GENDER_CUTOUTS[g.slug]!);
    const row = await prisma.category.upsert({
      where: { slug: g.slug },
      create: {
        name: g.name,
        slug: g.slug,
        sortOrder: g.sort,
        isActive: true,
        showInHomeCards: true,
        imageKey: keys.keyMd,
      },
      update: {
        name: g.name,
        imageKey: keys.keyMd,
        deletedAt: null,
        isActive: true,
        showInHomeCards: true,
        parentId: null,
      },
    });
    categories[g.slug] = row.id;
  }
  const typeDefs: [string, string][] = [
    ["tshirt", "تی‌شرت"],
    ["shirt", "پیراهن"],
    ["pants", "شلوار"],
    ["jacket", "کاپشن"],
    ["skirt", "دامن"],
    ["accessory", "اکسسوری"],
  ];
  for (let i = 0; i < typeDefs.length; i++) {
    const [slug, name] = typeDefs[i]!;
    const row = await prisma.category.upsert({
      where: { slug },
      create: { name, slug, sortOrder: 10 + i, isActive: true },
      update: { name, deletedAt: null, isActive: true, parentId: null },
    });
    categories[slug] = row.id;
  }

  const tagDefs = ["تابستانه", "کلاسیک", "اسپرت", "مجلسی", "نخی", "جدید"];
  const tagIds: Record<string, string> = {};
  for (const name of tagDefs) {
    const slug = name.replace(/\s/g, "-");
    const t = await prisma.tag.upsert({
      where: { slug },
      create: { name, slug },
      update: { name },
    });
    tagIds[name] = t.id;
  }

  const products: ProductDef[] = [
    {
      name: "شومیز ساده کرمی",
      slug: "shomiz-sade-kremi",
      typeCat: "shirt",
      genderCat: "lebas-zanane",
      brand: "mahna",
      price: 329_000,
      featured: true,
      gallery: 4,
      specs: [
        { name: "جنس", value: "نخ پنبه" },
        { name: "قد", value: "معمولی" },
        { name: "نگهداری", value: "شستشو با آب سرد" },
      ],
      tags: ["نخی", "تابستانه"],
      description: "شومیز کرم ساده و خوش‌دوخت برای استایل روزمره.",
    },
    {
      name: "پیراهن آستین بلند مردانه",
      slug: "pirahan-astin-boland-mardane",
      typeCat: "shirt",
      genderCat: "lebas-mardane",
      brand: "nova-style",
      price: 1_974_000,
      featured: true,
      gallery: 5,
      specs: [
        { name: "جنس", value: "پنبه مچ‌دار" },
        { name: "فیت", value: "اسلیم" },
        { name: "نگهداری", value: "اتو کم‌حرارت" },
      ],
      tags: ["کلاسیک", "جدید"],
      description: "پیراهن رسمی آستین بلند با دوخت تمیز.",
    },
    {
      name: "شلوار مردانه اسلش",
      slug: "shalvar-mardane-slash",
      typeCat: "pants",
      genderCat: "lebas-mardane",
      brand: "arian-mode",
      price: 952_000,
      featured: true,
      gallery: 4,
      specs: [
        { name: "جنس", value: "پنبه ترک" },
        { name: "فیت", value: "راحتی" },
        { name: "نگهداری", value: "شستشوی معمولی" },
      ],
      tags: ["اسپرت", "تابستانه"],
      description: "شلوار اسلش راحت برای پیاده‌روی و سفر.",
    },
    {
      name: "شومیز نخی محنا",
      slug: "shomiz-nakhi-mahna",
      typeCat: "shirt",
      genderCat: "lebas-zanane",
      brand: "mahna",
      price: 796_000,
      featured: true,
      gallery: 4,
      specs: [
        { name: "جنس", value: "نخ ۱۰۰٪" },
        { name: "فیت", value: "آزاد" },
        { name: "نگهداری", value: "خشک‌کن ملایم" },
      ],
      tags: ["نخی", "جدید"],
      description: "شومیز نخی محنا با بافت نرم و ت breathable.",
    },
    {
      name: "کراپ کت جین",
      slug: "crop-kt-jean",
      typeCat: "jacket",
      genderCat: "lebas-zanane",
      brand: "nova-style",
      price: 800_000,
      salePrice: 600_000,
      gallery: 4,
      specs: [
        { name: "جنس", value: "دنیم" },
        { name: "فیت", value: "کوتاه" },
        { name: "نگهداری", value: "شستشوی پشت‌ورو" },
      ],
      tags: ["جدید", "تابستانه"],
      description: "کت جین کراپ با رنگ آبی ملایم.",
    },
    {
      name: "شلوار جین مردانه بلونیل",
      slug: "shalvar-jean-blunil",
      typeCat: "pants",
      genderCat: "lebas-mardane",
      brand: "blunil",
      price: 1_800_000,
      salePrice: 1_620_000,
      gallery: 4,
      specs: [
        { name: "جنس", value: "دنیم ژاپنی" },
        { name: "فیت", value: "مام استایل" },
        { name: "نگهداری", value: "کم‌شستشو" },
      ],
      tags: ["کلاسیک"],
      description: "جین مردانه با دوخت بلونیل.",
    },
    {
      name: "تی شرت آستین کوتاه مردانه آریان",
      slug: "tshirt-arian",
      typeCat: "tshirt",
      genderCat: "lebas-mardane",
      brand: "arian-mode",
      price: 689_000,
      salePrice: 551_200,
      gallery: 4,
      specs: [
        { name: "جنس", value: "پنبه پیکه" },
        { name: "فیت", value: "معمولی" },
        { name: "نگهداری", value: "آویزان کردن" },
      ],
      tags: ["اسپرت", "تابستانه"],
      description: "تی‌شرت نرم آریان مد برای روزهای گرم.",
    },
    {
      name: "شومیز سونیا",
      slug: "shomiz-sonia",
      typeCat: "shirt",
      genderCat: "lebas-zanane",
      brand: "mahna",
      price: 740_000,
      salePrice: 592_000,
      gallery: 4,
      specs: [
        { name: "جنس", value: "نخ ویسکوز" },
        { name: "فیت", value: "زنانه" },
        { name: "نگهداری", value: "شستشوی ملایم" },
      ],
      tags: ["مجلسی", "جدید"],
      description: "شومیز سونیا با جزئیات گلدوزی ظریف.",
    },
  ];

  const extras: Array<
    Omit<ProductDef, "gallery" | "specs" | "tags" | "description"> & Partial<Pick<ProductDef, "allowBackorder">>
  > = [
    { name: "تی‌شرت پنبه‌ای زنانه", slug: "tshirt-zanane-panbe", typeCat: "tshirt", genderCat: "lebas-zanane", brand: "nova-style", price: 289_000 },
    { name: "مانتو کت‌دار مشکی", slug: "manto-kat-meshki", typeCat: "jacket", genderCat: "lebas-zanane", brand: "nova-style", price: 1_420_000 },
    { name: "دامن پلیسه کرم", slug: "daman-pleise-kerm", typeCat: "skirt", genderCat: "lebas-zanane", brand: "mahna", price: 540_000 },
    { name: "شلوار پارچه‌ای زنانه", slug: "shalvar-parche-zanane", typeCat: "pants", genderCat: "lebas-zanane", brand: "mahna", price: 720_000 },
    { name: "هودی بچگانه", slug: "hoodi-bachegane", typeCat: "jacket", genderCat: "lebas-bachegane", brand: "nova-style", price: 610_000 },
    { name: "تی‌شرت چاپی پسرانه", slug: "tshirt-pesaranee", typeCat: "tshirt", genderCat: "lebas-bachegane", brand: "arian-mode", price: 315_000 },
    { name: "کاپشن اسپرت مردانه", slug: "kapson-sport-mardane", typeCat: "jacket", genderCat: "lebas-mardane", brand: "blunil", price: 1_890_000 },
    { name: "شلوار کتان مردانه", slug: "shalvar-katan-mardane", typeCat: "pants", genderCat: "lebas-mardane", brand: "blunil", price: 880_000 },
    { name: "پیراهن چهارخانه", slug: "pirahan-chahar-khane", typeCat: "shirt", genderCat: "lebas-mardane", brand: "arian-mode", price: 760_000 },
    { name: "ست اکسسوری کمربند", slug: "kamarband-charm", typeCat: "accessory", genderCat: "lebas-mardane", brand: "nova-style", price: 390_000 },
    { name: "شال گردن بافت", slug: "shal-gardan", typeCat: "accessory", genderCat: "lebas-zanane", brand: "mahna", price: 275_000, allowBackorder: true },
    { name: "شومیز حریر مجلسی", slug: "shomiz-harir", typeCat: "shirt", genderCat: "lebas-zanane", brand: "mahna", price: 1_280_000 },
    { name: "شلوار جین فاق بلند", slug: "shalvar-jean-fagh", typeCat: "pants", genderCat: "lebas-zanane", brand: "nova-style", price: 910_000 },
    { name: "تی‌شرت اورسایز", slug: "tshirt-oversize", typeCat: "tshirt", genderCat: "lebas-zanane", brand: "nova-style", price: 430_000 },
    { name: "پیراهن بچه‌گانه گل‌دار", slug: "pirahan-bache-gol", typeCat: "shirt", genderCat: "lebas-bachegane", brand: "nova-style", price: 498_000 },
    { name: "دامن جین بچگانه", slug: "daman-jean-bache", typeCat: "skirt", genderCat: "lebas-bachegane", brand: "nova-style", price: 430_000 },
    { name: "پیراهن یقه‌گرد زنانه", slug: "pirahan-yaghe-zanane", typeCat: "shirt", genderCat: "lebas-zanane", brand: "mahna", price: 655_000 },
    { name: "کاپشن خز زنانه", slug: "kapson-kapushon-zanane", typeCat: "jacket", genderCat: "lebas-zanane", brand: "nova-style", price: 1_130_000 },
    { name: "شلوارک مردانه", slug: "shalvarak-mardane", typeCat: "pants", genderCat: "lebas-mardane", brand: "arian-mode", price: 520_000 },
    { name: "کلاه بافت بچگانه", slug: "kolah-baft-bache", typeCat: "accessory", genderCat: "lebas-bachegane", brand: "nova-style", price: 210_000 },
    { name: "ست ماسک و دستکش", slug: "set-dastkesh", typeCat: "accessory", genderCat: "lebas-zanane", brand: "mahna", price: 189_000 },
    { name: "نیم‌تنه ورزشی زنانه", slug: "nim-tane-sport", typeCat: "tshirt", genderCat: "lebas-zanane", brand: "arian-mode", price: 365_000 },
  ];

  for (const e of extras) {
    products.push({
      ...e,
      gallery: 2,
      specs: [
        { name: "جنس", value: "پارچه مرغوب" },
        { name: "فیت", value: "استاندارد" },
        { name: "نگهداری", value: "طبق برچسب داخلی" },
      ],
      tags: ["جدید"],
      description: `${e.name} — از مجموعه پوشاک نوا استایل.`,
    });
  }

  const catalog = products;
  const catalogSlugs = catalog.map((p) => p.slug);
  await prisma.orderItem.deleteMany({ where: { product: { slug: { notIn: catalogSlugs } } } });
  const stray = await prisma.product.findMany({
    where: { slug: { notIn: catalogSlugs }, deletedAt: null },
    select: { id: true },
  });
  if (stray.length) {
    const ids = stray.map((s) => s.id);
    await prisma.productVariant.deleteMany({ where: { productId: { in: ids } } });
    await prisma.product.deleteMany({ where: { id: { in: ids } } });
  }

  for (const p of catalog) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      create: {
        name: p.name,
        slug: p.slug,
        normalizedName: normalizeProductSearchName(p.name),
        primaryCategoryId: categories[p.typeCat]!,
        brandId: brands[p.brand]!,
        status: ProductStatus.PUBLISHED,
        publishedAt: new Date(),
        shortDescription: p.description,
        description: p.description,
        isFeatured: p.featured ?? false,
        allowBackorder: p.allowBackorder ?? false,
        seoTitle: `${p.name} | نوا استایل`,
        seoDescription: p.description,
        categories: {
          create: [{ categoryId: categories[p.typeCat]! }, { categoryId: categories[p.genderCat]! }],
        },
      },
      update: {
        name: p.name,
        normalizedName: normalizeProductSearchName(p.name),
        deletedAt: null,
        status: ProductStatus.PUBLISHED,
        shortDescription: p.description,
        description: p.description,
        allowBackorder: p.allowBackorder ?? false,
        isFeatured: p.featured ?? false,
        brandId: brands[p.brand]!,
        primaryCategoryId: categories[p.typeCat]!,
      },
    });

    await prisma.productSpec.deleteMany({ where: { productId: product.id } });
    for (let i = 0; i < p.specs.length; i++) {
      await prisma.productSpec.create({
        data: { productId: product.id, name: p.specs[i]!.name, value: p.specs[i]!.value, sortOrder: i },
      });
    }
    await prisma.productTag.deleteMany({ where: { productId: product.id } });
    for (const tag of p.tags) {
      const tagId = tagIds[tag];
      if (tagId) await prisma.productTag.create({ data: { productId: product.id, tagId } });
    }

    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    const imageCount = Math.max(p.gallery ?? 2, 1);
    const cropDef = PRODUCT_CROPS[p.slug];
    const catalogIdx = catalog.findIndex((row) => row.slug === p.slug);
    for (let i = 0; i < imageCount; i++) {
      const mirror = i % 2 === 1;
      let keys;
      if (cropDef) {
        keys = await storeReferenceProductImage(cropDef.ref, cropDef.crop, mirror, cropDef.stripBadge ?? false);
      } else {
        const pool = EXTRA_CROP_POOL[(catalogIdx + i) % EXTRA_CROP_POOL.length]!;
        keys = await storeReferenceProductImage(pool.ref, pool.crop, mirror, pool.stripBadge ?? false);
      }
      await prisma.productImage.create({
        data: {
          productId: product.id,
          keyThumb: keys.keyThumb,
          keyMd: keys.keyMd,
          keyLg: keys.keyLg,
          alt: `${p.name} — تصویر ${i + 1}`,
          sortOrder: i,
        },
      });
    }

    const kid = p.genderCat === "lebas-bachegane";
    const sizeList = kid ? ["age-4-6", "age-7-9"] : ["s", "m", "l", "xl"];
    const colorList = ["cream", "navy", "black"].slice(0, kid ? 2 : 3);
    let vi = 0;
    for (const sz of sizeList) {
      for (const cl of colorList) {
        const sku = `${p.slug}-${cl}-${sz}`.slice(0, 40);
        let onHand = 8 - vi;
        if (p.slug === "shal-gardan" && sz === "s" && cl === "cream") onHand = 0;
        if (p.slug === "manto-kat-meshki" && sz === "xl" && cl === "black") onHand = 0;
        const variant = await prisma.productVariant.upsert({
          where: { sku },
          create: {
            productId: product.id,
            sku,
            price: p.price,
            salePrice: p.salePrice ?? null,
            onHand: p.allowBackorder && onHand <= 0 ? 0 : Math.max(onHand, 0),
            sortOrder: vi,
            isActive: true,
          },
          update: {
            price: p.price,
            salePrice: p.salePrice ?? null,
            onHand: p.allowBackorder && onHand <= 0 ? 0 : Math.max(onHand, 0),
            deletedAt: null,
            isActive: true,
          },
        });
        await prisma.variantValue.upsert({
          where: { variantId_attributeValueId: { variantId: variant.id, attributeValueId: colorIds[cl]! } },
          create: { variantId: variant.id, attributeValueId: colorIds[cl]! },
          update: {},
        });
        await prisma.variantValue.upsert({
          where: { variantId_attributeValueId: { variantId: variant.id, attributeValueId: sizeIds[sz]! } },
          create: { variantId: variant.id, attributeValueId: sizeIds[sz]! },
          update: {},
        });
        vi += 1;
      }
    }
  }

  const heroKeys = await storeHeroBannerImage();
  await prisma.banner.deleteMany({});
  await prisma.banner.create({
    data: {
      title: "انواع پیراهن خنک زنانه",
      imageKey: heroKeys.keyLg,
      mobileImageKey: heroKeys.keyMd,
      link: "/c/lebas-zanane",
      placement: BannerPlacement.HERO,
      isActive: true,
      sortOrder: 0,
    },
  });

  await prisma.faq.deleteMany({});
  const faqs = [
    { q: "زمان ارسال پوشاک چقدر است؟", a: "معمولاً ۲ تا ۵ روز کاری در سراسر کشور." },
    { q: "آیا مرجوعی پوشاک ممکن است؟", a: "بله، تا ۷ روز با برچسب سالم و بدون استفاده." },
    { q: "سایزبندی چگونه است؟", a: "جدول سایز هر محصول در صفحه توضیحات آمده است." },
    { q: "کدام روش پرداخت فعال است؟", a: "پرداخت آنلاین از درگاه معتبر." },
  ];
  for (let i = 0; i < faqs.length; i++) {
    const f = faqs[i]!;
    await prisma.faq.create({ data: { question: f.q, answer: f.a, sortOrder: i, isPublished: true } });
  }

  await prisma.page.upsert({
    where: { slug: "about" },
    create: {
      slug: "about",
      title: "درباره نوا استایل",
      body: "نوا استایل فروشگاه تخصصی پوشاک زنانه، مردانه و بچگانه در اصفهان است.",
      isPublished: true,
      seoTitle: "درباره نوا استایل",
    },
    update: {
      title: "درباره نوا استایل",
      body: "نوا استایل فروشگاه تخصصی پوشاک زنانه، مردانه و بچگانه در اصفهان است.",
      isPublished: true,
    },
  });
  await prisma.page.upsert({
    where: { slug: "terms" },
    create: {
      slug: "terms",
      title: "شرایط بازگرداندن پوشاک",
      body: "مرجوعی فقط برای پوشاک سالم و بدون استفاده تا ۷ روز امکان‌پذیر است.",
      isPublished: true,
    },
    update: { isPublished: true, body: "مرجوعی فقط برای پوشاک سالم و بدون استفاده تا ۷ روز امکان‌پذیر است." },
  });
  await prisma.page.upsert({
    where: { slug: "contact" },
    create: {
      slug: "contact",
      title: "تماس با ما",
      body: "برای پشتیبانی سفارش و ارسال با تیم نوا استایل از طریق فرم تماس یا تلفن فروشگاه در اصفهان در تماس باشید.",
      isPublished: true,
      seoTitle: "تماس با نوا استایل",
    },
    update: {
      title: "تماس با ما",
      body: "برای پشتیبانی سفارش و ارسال با تیم نوا استایل از طریق فرم تماس یا تلفن فروشگاه در اصفهان در تماس باشید.",
      isPublished: true,
    },
  });
  await prisma.page.upsert({
    where: { slug: "shopping-guide" },
    create: {
      slug: "shopping-guide",
      title: "راهنمای خرید",
      body: "برای انتخاب سایز، ثبت سفارش و پیگیری ارسال پوشاک، مراحل راهنمای خرید نوا استایل را دنبال کنید.",
      isPublished: true,
    },
    update: {
      title: "راهنمای خرید",
      body: "برای انتخاب سایز، ثبت سفارش و پیگیری ارسال پوشاک، مراحل راهنمای خرید نوا استایل را دنبال کنید.",
      isPublished: true,
    },
  });
  await prisma.page.upsert({
    where: { slug: "product-report" },
    create: {
      slug: "product-report",
      title: "گزارش ایراد در محصول",
      body: "در صورت مشاهده ایراد در دوخت، رنگ یا سایز پوشاک، شماره سفارش و توضیح کوتاه را برای پشتیبانی ارسال کنید.",
      isPublished: true,
    },
    update: {
      title: "گزارش ایراد در محصول",
      body: "در صورت مشاهده ایراد در دوخت، رنگ یا سایز پوشاک، شماره سفارش و توضیح کوتاه را برای پشتیبانی ارسال کنید.",
      isPublished: true,
    },
  });

  const zanane = categories["lebas-zanane"]!;
  const existingNovaDiscount = await prisma.discount.findFirst({ where: { code: "NOVA10" } });
  if (existingNovaDiscount) {
    await prisma.discount.update({
      where: { id: existingNovaDiscount.id },
      data: { name: "تخفیف پوشاک ۱۰٪", isActive: true },
    });
  } else {
    await prisma.discount.create({
      data: {
        code: "NOVA10",
        name: "تخفیف پوشاک ۱۰٪",
        kind: DiscountKind.PERCENT,
        value: 10,
        appliesTo: DiscountAppliesTo.CATEGORIES,
        minOrderAmount: 300_000,
        maxDiscountAmount: 400_000,
        usageLimitTotal: 5000,
        usageLimitPerCustomer: 2,
        isActive: true,
        isAutomatic: false,
        startsAt: new Date(Date.now() - 86_400_000),
        endsAt: new Date(Date.now() + 365 * 86_400_000),
        targets: { create: [{ categoryId: zanane }] },
      },
    });
  }

  let headerMenu = await prisma.menu.findFirst({ where: { location: MenuLocation.HEADER } });
  if (!headerMenu) headerMenu = await prisma.menu.create({ data: { name: "سربرگ", location: MenuLocation.HEADER } });
  await prisma.menuItem.deleteMany({ where: { menuId: headerMenu.id } });
  await prisma.menuItem.createMany({
    data: [
      { menuId: headerMenu.id, label: "کالکشن‌ها", href: "/search", sortOrder: 0 },
      { menuId: headerMenu.id, label: "راهنمای خرید", href: "/page/shopping-guide", sortOrder: 1 },
      { menuId: headerMenu.id, label: "تماس با ما", href: "/page/contact", sortOrder: 2 },
    ],
  });

  let footerMenu = await prisma.menu.findFirst({ where: { location: MenuLocation.FOOTER } });
  if (!footerMenu) footerMenu = await prisma.menu.create({ data: { name: "پاورقی", location: MenuLocation.FOOTER } });
  await prisma.menuItem.deleteMany({ where: { menuId: footerMenu.id } });
  const services = await prisma.menuItem.create({
    data: { menuId: footerMenu.id, label: "خدمات مشتریان", href: "#", sortOrder: 0 },
  });
  await prisma.menuItem.createMany({
    data: [
      { menuId: footerMenu.id, parentId: services.id, label: "راهنمای خرید", href: "/page/shopping-guide", sortOrder: 0 },
      { menuId: footerMenu.id, parentId: services.id, label: "سوالات متداول", href: "/faq", sortOrder: 1 },
      { menuId: footerMenu.id, parentId: services.id, label: "گزارش ایراد در محصول", href: "/page/product-report", sortOrder: 2 },
      { menuId: footerMenu.id, parentId: services.id, label: "شرایط بازگرداندن محصول", href: "/page/terms", sortOrder: 3 },
    ],
  });
  const popular = await prisma.menuItem.create({
    data: { menuId: footerMenu.id, label: "محبوب‌ترین‌ها", href: "#", sortOrder: 1 },
  });
  await prisma.menuItem.createMany({
    data: [
      { menuId: footerMenu.id, parentId: popular.id, label: "لباس نوزاد", href: "/c/lebas-bachegane", sortOrder: 0 },
      { menuId: footerMenu.id, parentId: popular.id, label: "شلوار زنانه", href: "/c/pants", sortOrder: 1 },
      { menuId: footerMenu.id, parentId: popular.id, label: "پیراهن مردانه", href: "/c/lebas-mardane", sortOrder: 2 },
      { menuId: footerMenu.id, parentId: popular.id, label: "مانتو و شومیز", href: "/c/jacket", sortOrder: 3 },
    ],
  });

  await seedClothingReviewsOrders(prisma);

  const creditsDir = path.join(process.cwd(), "reference");
  mkdirSync(creditsDir, { recursive: true });
  const creditBody = [
    "# Image credits (Nova Style seed)",
    "",
    "Mode: reference",
    "",
    "Product, hero, and category cut-outs cropped from reference/1.webp and reference/2.webp (Nova Style design exports, 2048px).",
    "Blog and phone mockup regions from reference/3–6.webp are not used.",
    "",
  ].join("\n");
  writeFileSync(path.join(creditsDir, "CREDITS.md"), creditBody);

  await assertClothingOnly(prisma, new Set(catalog.map((p) => p.slug)));
}

async function seedClothingReviewsOrders(prisma: PrismaClient) {
  const hero = await prisma.product.findFirst({ where: { slug: "pirahan-astin-boland-mardane" }, include: { variants: { take: 1 } } });
  if (!hero?.variants[0]) return;

  const customer = await prisma.customer.upsert({
    where: { phone: "09121234567" },
    create: { phone: "09121234567", firstName: "سارا", lastName: "نوا" },
    update: {},
  });

  const existingReview = await prisma.review.count({ where: { productId: hero.id } });
  if (!existingReview) {
    await prisma.review.create({
      data: {
        productId: hero.id,
        customerId: customer.id,
        rating: 5,
        title: "دوخت عالی",
        body: "برای مهمانی عالی بود، سایز دقیق بود.",
        status: ReviewStatus.APPROVED,
      },
    });
  }

  const qCount = await prisma.question.count({ where: { productId: hero.id } });
  if (!qCount) {
    await prisma.question.create({
      data: {
        productId: hero.id,
        customerId: customer.id,
        authorName: "سارا",
        body: "آیا این پیراهن برای فصل گرم مناسب است؟",
        answer: "بله، بافت پنبه‌ای و خنک است.",
        status: QuestionStatus.APPROVED,
      },
    });
  }

  const province = await prisma.province.findFirst({ where: { slug: "isfahan" } });
  const city = province
    ? await prisma.city.findFirst({ where: { provinceId: province.id, slug: "isfahan-city" } }) ??
      (await prisma.city.findFirst({ where: { provinceId: province.id } }))
    : null;
  if (!province || !city) return;

  const statuses: OrderStatus[] = [
    OrderStatus.PENDING_PAYMENT,
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
  ];
  for (let i = 0; i < statuses.length; i++) {
    const number = `NOVA-${2400 + i}`;
    const exists = await prisma.order.findFirst({ where: { number } });
    if (exists) {
      await prisma.order.update({
        where: { id: exists.id },
        data: { status: statuses[i]!, createdAt: new Date() },
      });
      continue;
    }
    const unit = hero.variants[0]!.salePrice ?? hero.variants[0]!.price;
    await prisma.order.create({
      data: {
        number,
        customerId: customer.id,
        phone: customer.phone,
        status: statuses[i]!,
        subtotal: unit,
        discountTotal: 0,
        shippingTotal: 75_000,
        vatTotal: 0,
        grandTotal: unit + 75_000,
        shippingMethodName: "پست پیشتاز",
        shippingSnapshot: { method: "پست پیشتاز" },
        addressSnapshot: {
          line: "اصفهان، خیابان چهارباغ",
          city: city.name,
          province: province.name,
        },
        paidAt: statuses[i] !== OrderStatus.PENDING_PAYMENT ? new Date() : null,
        items: {
          create: {
            productId: hero.id,
            variantId: hero.variants[0]!.id,
            sku: hero.variants[0]!.sku,
            productName: hero.name,
            quantity: 1,
            unitPrice: unit,
            lineTotal: unit,
          },
        },
      },
    });
  }

  let method = await prisma.shippingMethod.findFirst({ where: { name: "پست پیشتاز" } });
  if (!method) {
    method = await prisma.shippingMethod.create({
      data: { name: "پست پیشتاز", provider: ShippingProvider.IRAN_POST, isActive: true, sortOrder: 0 },
    });
  }
  let weightMethod = await prisma.shippingMethod.findFirst({ where: { name: "پیک وزنی" } });
  if (!weightMethod) {
    weightMethod = await prisma.shippingMethod.create({
      data: { name: "پیک وزنی", provider: ShippingProvider.CUSTOM, isActive: true, sortOrder: 1 },
    });
  }

  for (const [zoneName, pslug] of [
    ["ارسال اصفهان", "isfahan"],
    ["ارسال تهران", "tehran"],
  ] as const) {
    const province = await prisma.province.findFirst({ where: { slug: pslug } });
    if (!province) continue;
    const zone =
      (await prisma.shippingZone.findFirst({ where: { name: zoneName } })) ??
      (await prisma.shippingZone.create({ data: { name: zoneName, isActive: true } }));
    const cities = await prisma.city.findMany({ where: { provinceId: province.id }, select: { id: true } });
    for (const city of cities) {
      await prisma.shippingZoneLocation.upsert({
        where: { zoneId_provinceId_cityId: { zoneId: zone.id, provinceId: province.id, cityId: city.id } },
        create: { zoneId: zone.id, provinceId: province.id, cityId: city.id },
        update: {},
      });
    }
    for (const m of [method, weightMethod]) {
      if (!m) continue;
      const rate = await prisma.shippingRate.findFirst({ where: { zoneId: zone.id, methodId: m.id } });
      if (!rate) {
        await prisma.shippingRate.create({
          data: {
            zoneId: zone.id,
            methodId: m.id,
            basis: m.id === weightMethod.id ? ShippingRateBasis.WEIGHT : ShippingRateBasis.PRICE,
            minValue: 0,
            maxValue: m.id === weightMethod.id ? 5_000 : 999_999_999,
            cost: m.id === weightMethod.id ? 45_000 : 65_000,
            freeAbove: m.id === weightMethod.id ? undefined : 1_500_000,
          },
        });
      }
    }
  }
}
