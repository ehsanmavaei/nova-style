import {
  BannerPlacement,
  DiscountAppliesTo,
  DiscountKind,
  MenuLocation,
  ProductStatus,
  QuestionStatus,
  ReviewStatus,
  ShippingProvider,
  ShippingRateBasis,
  type PrismaClient,
} from "@prisma/client";
import { normalizeProductSearchName } from "../src/lib/persian/normalize-text";
import { storeStarterImage } from "./starter-images";
import { insertMissingFaTranslations } from "./insert-missing-fa-translations";
import { seedStarterEnTranslations } from "./seed-starter-en-translations";
import { contentPrimaryLocale, localeModeFromEnv } from "../src/lib/i18n/locale-mode";
import {
  STARTER_BANNER_KEYS,
  STARTER_BRAND_SLUGS,
  STARTER_DISCOUNT_CODE,
  STARTER_FAQ_QUESTIONS,
  STARTER_FOOTER_MENU_NAME,
  STARTER_GENDER_CATEGORY_SLUGS,
  STARTER_HEADER_MENU_NAME,
  STARTER_PAGE_SLUGS,
  STARTER_PRODUCT_SLUGS,
  STARTER_TYPE_CATEGORY_SLUGS,
} from "./starter-catalog-slugs";

type ProductSeed = {
  slug: (typeof STARTER_PRODUCT_SLUGS)[number];
  name: string;
  typeSlug: (typeof STARTER_TYPE_CATEGORY_SLUGS)[number];
  genderSlug: (typeof STARTER_GENDER_CATEGORY_SLUGS)[number];
  brandSlug: (typeof STARTER_BRAND_SLUGS)[number];
  price: number;
  salePrice?: number;
  featured?: boolean;
  onHand?: number;
  hues: [number, number];
  tags: string[];
  specs: [string, string][];
  desc: string;
  imageCount?: number;
};

const PRODUCTS: ProductSeed[] = [
  { slug: "shomiz-linen-krem", name: "شومیز نخی کرم", typeSlug: "shirt", genderSlug: "lebas-zanane", brandSlug: "banu-garment", price: 385_000, salePrice: 346_000, featured: true, tags: ["پنبه‌ای", "تابستانه"], specs: [["جنس", "نخی"], ["قد", "معمولی"]], desc: "شومیز روزمره با بافت نرم.", hues: [45, 70] },
  { slug: "daman-plise-abi", name: "دامن پلیسه آبی", typeSlug: "skirt", genderSlug: "lebas-zanane", brandSlug: "arya-textile", price: 520_000, tags: ["کلاسیک", "جدید"], specs: [["جنس", "پلی‌استر"], ["فیت", "آزاد"]], desc: "دامن پلیسه مناسب مهمانی.", hues: [210, 240] },
  { slug: "manto-koton-meshki", name: "مانتو کتان مشکی", typeSlug: "jacket", genderSlug: "lebas-zanane", brandSlug: "radin-wear", price: 1_280_000, featured: true, tags: ["کلاسیک"], specs: [["جنس", "کتان"], ["فصل", "پاییز"]], desc: "مانتو رسمی با دوخت تمیز.", hues: [220, 260] },
  { slug: "tshirt-panbe-zanane", name: "تی‌شرت پنبه‌ای زنانه", typeSlug: "tshirt", genderSlug: "lebas-zanane", brandSlug: "banu-garment", price: 295_000, salePrice: 265_000, tags: ["پنبه‌ای", "اسپرت"], specs: [["جنس", "پنبه"], ["یقه", "گرد"]], desc: "تی‌شرت سبک برای روزهای گرم.", hues: [330, 10], imageCount: 3 },
  { slug: "shalvar-rahat-zanane", name: "شلوار راحتی زنانه", typeSlug: "pants", genderSlug: "lebas-zanane", brandSlug: "arya-textile", price: 610_000, onHand: 4, tags: ["اسپرت"], specs: [["جنس", "ویسکوز"], ["فیت", "گشاد"]], desc: "شلوار خانگی راحت.", hues: [160, 190] },
  { slug: "pirahan-mardane-sefid", name: "پیراهن مردانه سفید", typeSlug: "shirt", genderSlug: "lebas-mardane", brandSlug: "radin-wear", price: 690_000, featured: true, tags: ["کلاسیک", "پنبه‌ای"], specs: [["جنس", "پنبه"], ["فیت", "اسلیم"]], desc: "پیراهن رسمی برای محل کار.", hues: [200, 220] },
  { slug: "shalvar-jean-tire", name: "شلوار جین تیره", typeSlug: "pants", genderSlug: "lebas-mardane", brandSlug: "radin-wear", price: 980_000, salePrice: 880_000, tags: ["اسپرت"], specs: [["جنس", "دنیم"], ["فیت", "مام"]], desc: "جین مقاوم با رنگ تیره.", hues: [230, 250] },
  { slug: "kapson-sport-coal", name: "کاپشن اسپرت زغالی", typeSlug: "jacket", genderSlug: "lebas-mardane", brandSlug: "arya-textile", price: 1_450_000, tags: ["جدید", "اسپرت"], specs: [["آستر", "پشم"], ["جنس", "پلی‌استر"]], desc: "کاپشن گرم پاییزی.", hues: [210, 180] },
  { slug: "tshirt-chap-mardane", name: "تی‌شرت چاپی مردانه", typeSlug: "tshirt", genderSlug: "lebas-mardane", brandSlug: "banu-garment", price: 340_000, onHand: 18, tags: ["تابستانه"], specs: [["جنس", "پنبه پیکه"], ["چاپ", "سیلک"]], desc: "تی‌شرت با طرح مینیمال.", hues: [20, 40] },
  { slug: "kafsh-mardane-casual", name: "کفش کژوال مردانه", typeSlug: "kafsh", genderSlug: "lebas-mardane", brandSlug: "arya-textile", price: 2_150_000, featured: true, salePrice: 1_950_000, tags: ["کلاسیک"], specs: [["کفی", "طبی"], ["جنس", "چرم مصنوعی"]], desc: "کفش روزمره سبک.", hues: [30, 50], imageCount: 3 },
  { slug: "kafsh-zanane-raho", name: "کفش راحتی زنانه", typeSlug: "kafsh", genderSlug: "lebas-zanane", brandSlug: "banu-garment", price: 1_780_000, salePrice: 1_620_000, tags: ["اسپرت"], specs: [["پاشنه", "۳ سانتی"], ["رنگ", "همه فصل"]], desc: "کفش راحت برای پیاده‌روی.", hues: [300, 330] },
  { slug: "hoodi-bache-sorati", name: "هودی بچگانه صورتی", typeSlug: "jacket", genderSlug: "lebas-bachegane", brandSlug: "yekta-kids", price: 640_000, tags: ["جدید", "پنبه‌ای"], specs: [["سایز", "۴ تا ۱۲ سال"], ["جنس", "پنبه"]], desc: "هودی نرم برای پاییز.", hues: [340, 20] },
  { slug: "shalvar-bache-khaki", name: "شلوار بچگانه خاکی", typeSlug: "pants", genderSlug: "lebas-bachegane", brandSlug: "yekta-kids", price: 420_000, onHand: 6, tags: ["اسپرت"], specs: [["جنس", "کتان"], ["کمر", "کشی"]], desc: "شلوار بازی و مدرسه.", hues: [80, 110] },
  { slug: "kolah-aksesuar-baf", name: "کلاه بافت", typeSlug: "aksesuar", genderSlug: "lebas-zanane", brandSlug: "arya-textile", price: 185_000, onHand: 2, tags: ["تابستانه"], specs: [["جنس", "اکریلیک"], ["فصل", "زمستان"]], desc: "کلاه گرم و سبک.", hues: [15, 45] },
];

export async function runSeedStarterCatalog(prisma: PrismaClient): Promise<void> {
  const mode = localeModeFromEnv() ?? "BOTH";
  const contentPrimary = contentPrimaryLocale(mode);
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

  const colorDefs = [
    { slug: "cream", value: "کرم", hex: "#f3e8d8" },
    { slug: "navy", value: "سرمه‌ای", hex: "#1e2a4a" },
    { slug: "black", value: "مشکی", hex: "#111827" },
    { slug: "gray", value: "طوسی", hex: "#9ca3af" },
    { slug: "brown", value: "قهوه‌ای", hex: "#6b4a2e" },
  ];
  const sizeDefs = [
    { slug: "xs", value: "XS" },
    { slug: "s", value: "S" },
    { slug: "m", value: "M" },
    { slug: "l", value: "L" },
    { slug: "xl", value: "XL" },
    { slug: "age-4-6", value: "۴-۶ سال" },
    { slug: "age-7-9", value: "۷-۹ سال" },
  ];

  const colorIds: Record<string, string> = {};
  for (const c of colorDefs) {
    const row = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: colorAttr.id, slug: c.slug } },
      create: { attributeId: colorAttr.id, value: c.value, slug: c.slug, colorHex: c.hex },
      update: {},
    });
    colorIds[c.slug] = row.id;
  }
  const sizeIds: Record<string, string> = {};
  for (const s of sizeDefs) {
    const row = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: sizeAttr.id, slug: s.slug } },
      create: { attributeId: sizeAttr.id, value: s.value, slug: s.slug },
      update: {},
    });
    sizeIds[s.slug] = row.id;
  }

  const categoryIds: Record<string, string> = {};
  const genderDefs = [
    { slug: "lebas-zanane", name: "لباس زنانه", sort: 0, hue: 330 },
    { slug: "lebas-mardane", name: "لباس مردانه", sort: 1, hue: 215 },
    { slug: "lebas-bachegane", name: "لباس بچگانه", sort: 2, hue: 45 },
  ] as const;
  for (const g of genderDefs) {
    const img = await storeStarterImage(`starter/categories/${g.slug}`, g.hue);
    const row = await prisma.category.upsert({
      where: { slug: g.slug },
      create: {
        name: g.name,
        slug: g.slug,
        sortOrder: g.sort,
        isActive: true,
        showInHomeCards: true,
        showInHomeStripWhenEmpty: false,
        imageKey: img.keyMd,
      },
      update: {},
    });
    categoryIds[g.slug] = row.id;
    if (!row.imageKey) {
      await prisma.category.update({ where: { id: row.id }, data: { imageKey: img.keyMd } });
    }
  }

  const typeDefs: { slug: (typeof STARTER_TYPE_CATEGORY_SLUGS)[number]; name: string; hue: number }[] = [
    { slug: "tshirt", name: "تی‌شرت", hue: 12 },
    { slug: "shirt", name: "پیراهن و شومیز", hue: 195 },
    { slug: "pants", name: "شلوار", hue: 235 },
    { slug: "jacket", name: "کاپشن و مانتو", hue: 280 },
    { slug: "skirt", name: "دامن", hue: 320 },
    { slug: "kafsh", name: "کفش", hue: 35 },
    { slug: "aksesuar", name: "اکسسوری", hue: 55 },
  ];
  for (let i = 0; i < typeDefs.length; i++) {
    const t = typeDefs[i]!;
    const img = await storeStarterImage(`starter/categories/${t.slug}`, t.hue);
    const row = await prisma.category.upsert({
      where: { slug: t.slug },
      create: {
        name: t.name,
        slug: t.slug,
        sortOrder: 20 + i,
        isActive: true,
        showInHomeCards: false,
        showInHomeStripWhenEmpty: true,
        iconName: t.slug,
        imageKey: img.keyMd,
      },
      update: {},
    });
    categoryIds[t.slug] = row.id;
    if (!row.imageKey) {
      await prisma.category.update({ where: { id: row.id }, data: { imageKey: img.keyMd, iconName: t.slug } });
    }
  }

  const brandDefs: { slug: (typeof STARTER_BRAND_SLUGS)[number]; name: string; hue: number }[] = [
    { slug: "banu-garment", name: "بانو گارمنت", hue: 300 },
    { slug: "radin-wear", name: "رادین پوش", hue: 220 },
    { slug: "arya-textile", name: "آریا تکس", hue: 170 },
    { slug: "yekta-kids", name: "یکتا کیدز", hue: 40 },
  ];
  const brandIds: Record<string, string> = {};
  for (const b of brandDefs) {
    const logo = await storeStarterImage(`starter/brands/${b.slug}`, b.hue, b.hue + 60);
    const row = await prisma.brand.upsert({
      where: { slug: b.slug },
      create: { name: b.name, slug: b.slug, isActive: true, logoKey: logo.keyMd },
      update: {},
    });
    brandIds[b.slug] = row.id;
    if (!row.logoKey) {
      await prisma.brand.update({ where: { id: row.id }, data: { logoKey: logo.keyMd } });
    }
  }

  const tagNames = ["تابستانه", "کلاسیک", "اسپرت", "جدید", "پنبه‌ای"];
  const tagIds: Record<string, string> = {};
  for (const name of tagNames) {
    const slug = name.replace(/\s/g, "-");
    const row = await prisma.tag.upsert({
      where: { slug },
      create: { name, slug },
      update: {},
    });
    tagIds[name] = row.id;
  }

  const now = new Date();
  for (const p of PRODUCTS) {
    const typeId = categoryIds[p.typeSlug]!;
    const genderId = categoryIds[p.genderSlug]!;
    const brandId = brandIds[p.brandSlug]!;
    const publishedAt = p.tags.includes("جدید") ? new Date(now.getTime() - 2 * 86_400_000) : new Date(now.getTime() - 30 * 86_400_000);

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      create: {
        name: p.name,
        slug: p.slug,
        normalizedName: normalizeProductSearchName(p.name),
        primaryCategoryId: typeId,
        brandId,
        status: ProductStatus.PUBLISHED,
        publishedAt,
        shortDescription: p.desc,
        description: p.desc,
        isFeatured: p.featured ?? false,
        categories: { create: [{ categoryId: typeId }, { categoryId: genderId }] },
      },
      update: {},
    });

    for (const cid of [typeId, genderId]) {
      await prisma.productCategory.upsert({
        where: { productId_categoryId: { productId: product.id, categoryId: cid } },
        create: { productId: product.id, categoryId: cid },
        update: {},
      });
    }

    const imgCount = p.imageCount ?? 2;
    const existingImages = await prisma.productImage.count({ where: { productId: product.id } });
    if (existingImages < imgCount) {
      for (let i = existingImages; i < imgCount; i++) {
        const keys = await storeStarterImage(`starter/products/${p.slug}/${i}`, p.hues[0] + i * 8, p.hues[1]);
        await prisma.productImage.create({
          data: {
            productId: product.id,
            keyThumb: keys.keyThumb,
            keyMd: keys.keyMd,
            keyLg: keys.keyLg,
            alt: `${p.name} — تصویر ${i + 1}`,
            sortOrder: i,
            width: keys.width,
            height: keys.height,
          },
        });
      }
    }

    const specCount = await prisma.productSpec.count({ where: { productId: product.id } });
    if (specCount === 0) {
      for (let i = 0; i < p.specs.length; i++) {
        const [name, value] = p.specs[i]!;
        await prisma.productSpec.create({ data: { productId: product.id, name, value, sortOrder: i } });
      }
    }

    const tagCount = await prisma.productTag.count({ where: { productId: product.id } });
    if (tagCount === 0) {
      for (const tag of p.tags) {
        const tagId = tagIds[tag];
        if (tagId) await prisma.productTag.create({ data: { productId: product.id, tagId } });
      }
    }

    await prisma.productOption.upsert({
      where: { productId_attributeId: { productId: product.id, attributeId: colorAttr.id } },
      create: { productId: product.id, attributeId: colorAttr.id, sortOrder: 0 },
      update: {},
    });
    await prisma.productOption.upsert({
      where: { productId_attributeId: { productId: product.id, attributeId: sizeAttr.id } },
      create: { productId: product.id, attributeId: sizeAttr.id, sortOrder: 1 },
      update: {},
    });

    const kid = p.genderSlug === "lebas-bachegane";
    const colorSlugs = kid ? ["navy", "gray"] : ["cream", "navy", "black"];
    const sizeSlugs = kid ? ["age-4-6", "age-7-9", "m", "l"] : ["s", "m", "l", "xl"];
    let vi = 0;
    for (const cl of colorSlugs) {
      for (const sz of sizeSlugs) {
        const sku = `${p.slug}-${cl}-${sz}`.slice(0, 48);
        const onHand = p.onHand ?? Math.max(2, 18 - vi);
        const variant = await prisma.productVariant.upsert({
          where: { sku },
          create: {
            productId: product.id,
            sku,
            price: p.price,
            salePrice: p.salePrice ?? null,
            onHand,
            sortOrder: vi,
            isActive: true,
          },
          update: {},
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

  const bannerDefs = [
    { key: STARTER_BANNER_KEYS[0], title: "کالکشن تابستانه زنانه", link: "/c/lebas-zanane", hue: 330 },
    { key: STARTER_BANNER_KEYS[1], title: "پوشاک مردانه", link: "/c/lebas-mardane", hue: 215 },
  ] as const;
  for (let i = 0; i < bannerDefs.length; i++) {
    const b = bannerDefs[i]!;
    const existing = await prisma.banner.findFirst({ where: { title: b.title } });
    if (!existing) {
      const keys = await storeStarterImage(`starter/banners/${b.key}`, b.hue);
      await prisma.banner.create({
        data: {
          title: b.title,
          subtitle: "ارسال سریع سراسر کشور",
          ctaLabel: "مشاهده",
          imageKey: keys.keyLg,
          mobileImageKey: keys.keyMd,
          link: b.link,
          placement: BannerPlacement.HERO,
          isActive: true,
          sortOrder: i,
        },
      });
    }
  }

  const pages: { slug: (typeof STARTER_PAGE_SLUGS)[number]; title: string; body: string }[] = [
    { slug: "about", title: "درباره فروشگاه", body: "فروشگاه اینترنتی پوشاک با تمرکز بر کیفیت پارچه و ارسال به‌موقع." },
    { slug: "contact", title: "تماس با ما", body: "از طریق فرم تماس یا تلفن پشتیبانی با ما در ارتباط باشید." },
    { slug: "shopping-guide", title: "راهنمای خرید", body: "انتخاب سایز، افزودن به سبد و تکمیل پرداخت را در سه قدم انجام دهید." },
    { slug: "terms", title: "شرایط بازگشت کالا", body: "کالا تا ۷ روز در صورت سالم بودن بسته‌بندی قابل بازگشت است." },
    { slug: "privacy", title: "حریم خصوصی", body: "اطلاعات تماس شما فقط برای پردازش سفارش استفاده می‌شود." },
  ];
  for (const pg of pages) {
    await prisma.page.upsert({
      where: { slug: pg.slug },
      create: { slug: pg.slug, title: pg.title, body: pg.body, isPublished: true },
      update: {},
    });
  }

  const faqAnswers = [
    "۲ تا ۵ روز کاری بسته به شهر مقصد.",
    "تا ۷ روز با برچسب و بسته سالم.",
    "جدول سایز در صفحه هر محصول درج شده است.",
    "بر اساس وزن و شهر مقصد در تسویه حساب.",
    "خیر؛ پرداخت آنلاین فعال است.",
    "از بخش سفارش‌های من در حساب کاربری.",
  ];
  for (let i = 0; i < STARTER_FAQ_QUESTIONS.length; i++) {
    const question = STARTER_FAQ_QUESTIONS[i]!;
    const existing = await prisma.faq.findFirst({ where: { question } });
    if (!existing) {
      await prisma.faq.create({
        data: { question, answer: faqAnswers[i]!, sortOrder: i, isPublished: true },
      });
    }
  }

  let header = await prisma.menu.findFirst({
    where: { location: MenuLocation.HEADER, name: STARTER_HEADER_MENU_NAME },
  });
  if (!header) {
    header = await prisma.menu.create({ data: { name: STARTER_HEADER_MENU_NAME, location: MenuLocation.HEADER } });
  }
  if ((await prisma.menuItem.count({ where: { menuId: header.id } })) === 0) {
    await prisma.menuItem.createMany({
      data: [
        { menuId: header.id, label: "فروشگاه", href: "/search", sortOrder: 0 },
        { menuId: header.id, label: "زنانه", href: "/c/lebas-zanane", sortOrder: 1 },
        { menuId: header.id, label: "مردانه", href: "/c/lebas-mardane", sortOrder: 2 },
        { menuId: header.id, label: "راهنمای خرید", href: "/page/shopping-guide", sortOrder: 3 },
      ],
    });
  }

  let footer = await prisma.menu.findFirst({
    where: { location: MenuLocation.FOOTER, name: STARTER_FOOTER_MENU_NAME },
  });
  if (!footer) {
    footer = await prisma.menu.create({ data: { name: STARTER_FOOTER_MENU_NAME, location: MenuLocation.FOOTER } });
  }
  if ((await prisma.menuItem.count({ where: { menuId: footer.id } })) === 0) {
    const services = await prisma.menuItem.create({
      data: { menuId: footer.id, label: "خدمات مشتریان", href: "#", sortOrder: 0 },
    });
    await prisma.menuItem.createMany({
      data: [
        { menuId: footer.id, parentId: services.id, label: "سوالات متداول", href: "/faq", sortOrder: 0 },
        { menuId: footer.id, parentId: services.id, label: "شرایط بازگشت", href: "/page/terms", sortOrder: 1 },
        { menuId: footer.id, parentId: services.id, label: "حریم خصوصی", href: "/page/privacy", sortOrder: 2 },
        { menuId: footer.id, label: "تماس", href: "/page/contact", sortOrder: 1 },
      ],
    });
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (settings?.freeShippingThreshold == null) {
    await prisma.storeSettings.update({
      where: { id: 1 },
      data: { freeShippingThreshold: 1_500_000, paymentTestMode: false },
    });
  }

  const province =
    (await prisma.province.findFirst({ where: { slug: "tehran" } })) ??
    (await prisma.province.findFirstOrThrow());
  const cities = await prisma.city.findMany({ where: { provinceId: province.id }, take: 5 });
  let method = await prisma.shippingMethod.findFirst({ where: { name: "پست پیشتاز" } });
  if (!method) {
    method = await prisma.shippingMethod.create({
      data: { name: "پست پیشتاز", provider: ShippingProvider.IRAN_POST, isActive: true, sortOrder: 0 },
    });
  }
  let zone = await prisma.shippingZone.findFirst({ where: { name: "ارسال سراسری" } });
  if (!zone) {
    zone = await prisma.shippingZone.create({ data: { name: "ارسال سراسری", isActive: true } });
  }
  for (const city of cities) {
    await prisma.shippingZoneLocation.upsert({
      where: { zoneId_provinceId_cityId: { zoneId: zone.id, provinceId: province.id, cityId: city.id } },
      create: { zoneId: zone.id, provinceId: province.id, cityId: city.id },
      update: {},
    });
  }
  const hasRate = await prisma.shippingRate.findFirst({ where: { zoneId: zone.id, methodId: method.id } });
  if (!hasRate) {
    await prisma.shippingRate.create({
      data: {
        zoneId: zone.id,
        methodId: method.id,
        basis: ShippingRateBasis.PRICE,
        minValue: 0,
        maxValue: 999_999_999,
        cost: 75_000,
        freeAbove: 1_500_000,
      },
    });
  }

  const existingDiscount = await prisma.discount.findFirst({ where: { code: STARTER_DISCOUNT_CODE } });
  if (!existingDiscount) {
    await prisma.discount.create({
      data: {
        code: STARTER_DISCOUNT_CODE,
        name: "تخفیف خوش‌آمدگویی",
        kind: DiscountKind.PERCENT,
        value: 10,
        appliesTo: DiscountAppliesTo.ALL,
        minOrderAmount: 300_000,
        maxDiscountAmount: 250_000,
        isActive: true,
        startsAt: new Date(now.getTime() - 86_400_000),
        endsAt: new Date(now.getTime() + 365 * 86_400_000),
      },
    });
  }

  const reviewAuthors = [
    { phone: "09193001001", name: "مریم", productSlug: "shomiz-linen-krem", title: "دوخت تمیز", body: "پارچه نرم و سایز دقیق بود.", rating: 5 },
    { phone: "09193001002", name: "رضا", productSlug: "pirahan-mardane-sefid", title: "مناسب محل کار", body: "رنگ سفید بعد از شستشو ثابت ماند.", rating: 4 },
    { phone: "09193001003", name: "الهام", productSlug: "kafsh-zanane-raho", title: "راحت است", body: "برای پیاده‌روی روزانه عالی بود.", rating: 5 },
  ];
  for (const r of reviewAuthors) {
    const product = await prisma.product.findUnique({ where: { slug: r.productSlug } });
    if (!product) continue;
    const exists = await prisma.review.findFirst({ where: { productId: product.id, title: r.title } });
    if (exists) continue;
    const customer = await prisma.customer.upsert({
      where: { phone: r.phone },
      create: { phone: r.phone, firstName: r.name },
      update: {},
    });
    await prisma.review.create({
      data: {
        productId: product.id,
        customerId: customer.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        status: ReviewStatus.APPROVED,
      },
    });
  }

  const owner = await prisma.staffUser.findFirst({ where: { role: "OWNER", isActive: true } });
  const qa = [
    { productSlug: "tshirt-panbe-zanane", author: "سارا", q: "آیا این تی‌شرت آبرفت دارد؟", a: "خیر؛ پس از شستشوی اول اندکی جمع می‌شود." },
    { productSlug: "shalvar-jean-tire", author: "امیر", q: "سایز جین راسته است؟", a: "بله؛ طبق جدول سایز انتخاب کنید." },
  ];
  for (const item of qa) {
    const product = await prisma.product.findUnique({ where: { slug: item.productSlug } });
    if (!product) continue;
    const exists = await prisma.question.findFirst({ where: { productId: product.id, body: item.q } });
    if (exists) continue;
    await prisma.question.create({
      data: {
        productId: product.id,
        authorName: item.author,
        body: item.q,
        answer: item.a,
        status: QuestionStatus.APPROVED,
        answeredById: owner?.id ?? null,
      },
    });
  }

  if (contentPrimary === "en" || mode === "BOTH") {
    await seedStarterEnTranslations(prisma);
  }

  await insertMissingFaTranslations(prisma);
}