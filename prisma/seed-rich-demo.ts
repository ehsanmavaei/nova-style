import {
  BannerPlacement,
  MenuLocation,
  OrderStatus,
  PrismaClient,
  ProductStatus,
  ShippingProvider,
  ShippingRateBasis,
} from "@prisma/client";
import sharp from "sharp";
import { normalizeProductSearchName } from "../src/lib/persian/normalize-text";
import { processAndStoreProductImage } from "../src/server/storage/image-pipeline";

const CATEGORY_DEFS = [
  { slug: "poshak", name: "پوشاک", sortOrder: 0 },
  { slug: "kafsh", name: "کفش", sortOrder: 1 },
  { slug: "aksesuar", name: "اکسسوری", sortOrder: 2 },
  { slug: "khane", name: "خانه و آشپزخانه", sortOrder: 3 },
  { slug: "digital", name: "لوازم دیجیتال", sortOrder: 4 },
] as const;

const PRODUCT_NAMES: Record<string, string[]> = {
  poshak: [
    "پیراهن مردانه کلاسیک",
    "شلوار جین مردانه",
    "کاپشن زمستانی",
    "تی‌شرت نخی",
    "مانتو زنانه",
    "شال کلاسیک",
    "کامیسول ناموجود",
  ],
  kafsh: ["کفش ورزشی مردانه", "صندل تابستانی", "بوت چرمی", "کفش رسمی", "کتانی بچگانه", "دمپایی خانگی"],
  aksesuar: ["کیف دستی چرم", "کمربند چرمی", "ساعت مچی", "عینک آفتابی", "کلاه کپ", "دستبند نقره"],
  khane: ["قابلمه گرانیت", "ست لیوان", "پتوی نرم", "رختخواب یک‌نفره", "چراغ مطالعه", "ظرف نگهداری"],
  digital: ["هدفون بی‌سیم", "پاوربانک ۲۰۰۰۰", "کابل شارژ", "ماوس بی‌سیم", "پایه موبایل", "فلش ۶۴ گیگ"],
};

async function placeholderImageKeys(hue: number, label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
  <rect width="600" height="600" fill="hsl(${hue},55%,45%)"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="28" font-family="sans-serif">${label}</text>
  </svg>`;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return processAndStoreProductImage(buf, "seed");
}

export async function seedRichDemo(prisma: PrismaClient): Promise<void> {
  const brand = await prisma.brand.upsert({
    where: { slug: "namune" },
    create: { name: "برند نمونه", slug: "namune", isActive: true },
    update: { deletedAt: null, isActive: true },
  });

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
    { slug: "red", value: "قرمز", hex: "#dc2626" },
    { slug: "blue", value: "آبی", hex: "#2563eb" },
    { slug: "black", value: "مشکی", hex: "#111827" },
  ];
  const sizes = [
    { slug: "s", value: "S" },
    { slug: "m", value: "M" },
    { slug: "l", value: "L" },
  ];

  const colorValues: Record<string, string> = {};
  for (const c of colors) {
    const v = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: colorAttr.id, slug: c.slug } },
      create: { attributeId: colorAttr.id, value: c.value, slug: c.slug, colorHex: c.hex },
      update: { value: c.value },
    });
    colorValues[c.slug] = v.id;
  }
  const sizeValues: Record<string, string> = {};
  for (const s of sizes) {
    const v = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: sizeAttr.id, slug: s.slug } },
      create: { attributeId: sizeAttr.id, value: s.value, slug: s.slug },
      update: { value: s.value },
    });
    sizeValues[s.slug] = v.id;
  }

  const categories: Record<string, string> = {};
  for (const cat of CATEGORY_DEFS) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: { name: cat.name, slug: cat.slug, sortOrder: cat.sortOrder, isActive: true },
      update: { name: cat.name, deletedAt: null, isActive: true },
    });
    categories[cat.slug] = row.id;
  }

  let hue = 200;
  let productIndex = 0;
  for (const [catSlug, names] of Object.entries(PRODUCT_NAMES)) {
    for (const name of names) {
      productIndex += 1;
      const slug =
        catSlug === "poshak" && name.startsWith("پیراهن")
          ? "pirahan-mardane"
          : catSlug === "poshak" && name.startsWith("شال")
            ? "shal-klasik"
            : catSlug === "poshak" && name.startsWith("کامیسول")
              ? "kamisol-namojud"
              : `${catSlug}-${productIndex}`;
      const allowBackorder = slug === "shal-klasik";
      const onHandDefault = slug === "kamisol-namojud" ? 0 : slug === "shal-klasik" ? 1 : 8 + (productIndex % 5);
      const hasSale = productIndex % 4 === 0;
      const basePrice = 150_000 + productIndex * 25_000;

      const product = await prisma.product.upsert({
        where: { slug },
        create: {
          name,
          slug,
          normalizedName: normalizeProductSearchName(name),
          primaryCategoryId: categories[catSlug]!,
          brandId: brand.id,
          status: ProductStatus.PUBLISHED,
          publishedAt: new Date(),
          shortDescription: `نمونه ${name} برای دمو`,
          allowBackorder,
          isFeatured: productIndex <= 6,
          lowStockThreshold: 3,
          categories: { create: { categoryId: categories[catSlug]! } },
        },
        update: {
          name,
          normalizedName: normalizeProductSearchName(name),
          deletedAt: null,
          status: ProductStatus.PUBLISHED,
          allowBackorder,
          isFeatured: productIndex <= 6,
        },
      });

      const imgCount = await prisma.productImage.count({ where: { productId: product.id } });
      if (imgCount === 0) {
        hue = (hue + 37) % 360;
        const keys = await placeholderImageKeys(hue, name.slice(0, 8));
        await prisma.productImage.create({
          data: {
            productId: product.id,
            keyThumb: keys.keyThumb,
            keyMd: keys.keyMd,
            keyLg: keys.keyLg,
            alt: name,
            sortOrder: 0,
          },
        });
      }

      const variantDefs =
        slug === "pirahan-mardane"
          ? [
              { sku: "SHIRT-RED-M", color: "red", size: "m", onHand: 12 },
              { sku: "SHIRT-BLUE-M", color: "blue", size: "m", onHand: 8, sale: 790_000 },
            ]
          : slug === "shal-klasik"
            ? [{ sku: "SCARF-01", color: "red", size: "m", onHand: 1 }]
            : [
                {
                  sku: `${slug.toUpperCase().slice(0, 12)}-R-M`,
                  color: "red",
                  size: "m",
                  onHand: onHandDefault,
                },
                {
                  sku: `${slug.toUpperCase().slice(0, 12)}-B-L`,
                  color: "blue",
                  size: "l",
                  onHand: Math.max(0, onHandDefault - 2),
                  sale: hasSale ? Math.round(basePrice * 0.85) : undefined,
                },
              ];

      for (let vi = 0; vi < variantDefs.length; vi++) {
        const vd = variantDefs[vi]!;
        const variant = await prisma.productVariant.upsert({
          where: { sku: vd.sku },
          create: {
            productId: product.id,
            sku: vd.sku,
            price: basePrice,
            salePrice: vd.sale ?? (hasSale ? Math.round(basePrice * 0.9) : null),
            onHand: vd.onHand,
            sortOrder: vi,
          },
          update: {
            productId: product.id,
            price: basePrice,
            salePrice: vd.sale ?? (hasSale ? Math.round(basePrice * 0.9) : null),
            onHand: vd.onHand,
            deletedAt: null,
          },
        });
        if (vd.color) {
          await prisma.variantValue.upsert({
            where: {
              variantId_attributeValueId: {
                variantId: variant.id,
                attributeValueId: colorValues[vd.color]!,
              },
            },
            create: { variantId: variant.id, attributeValueId: colorValues[vd.color]! },
            update: {},
          });
        }
        if (vd.size) {
          await prisma.variantValue.upsert({
            where: {
              variantId_attributeValueId: {
                variantId: variant.id,
                attributeValueId: sizeValues[vd.size]!,
              },
            },
            create: { variantId: variant.id, attributeValueId: sizeValues[vd.size]! },
            update: {},
          });
        }
      }
    }
  }

  const bannerCount = await prisma.banner.count();
  if (bannerCount < 3) {
    const placements = [BannerPlacement.HERO, BannerPlacement.HERO, BannerPlacement.MID];
    for (let i = 0; i < 3; i++) {
      const keys = await placeholderImageKeys(40 + i * 80, `بنر ${i + 1}`);
      await prisma.banner.create({
        data: {
          title: `پیشنهاد ویژه ${i + 1}`,
          imageKey: keys.keyMd,
          mobileImageKey: keys.keyMd,
          link: i === 0 ? "/c/poshak" : "/c/kafsh",
          sortOrder: i,
          isActive: true,
          placement: placements[i]!,
        },
      });
    }
  }

  await prisma.page.upsert({
    where: { slug: "terms" },
    create: {
      slug: "terms",
      title: "قوانین و مقررات",
      body: "متن نمونه قوانین فروشگاه دمو.",
      isPublished: true,
    },
    update: { isPublished: true },
  });
  await prisma.page.upsert({
    where: { slug: "privacy" },
    create: {
      slug: "privacy",
      title: "حریم خصوصی",
      body: "متن نمونه حریم خصوصی.",
      isPublished: true,
    },
    update: { isPublished: true },
  });

  const faqCount = await prisma.faq.count();
  if (faqCount < 4) {
    const faqs = [
      { q: "زمان ارسال چقدر است؟", a: "معمولاً ۲ تا ۵ روز کاری." },
      { q: "آیا امکان مرجوعی وجود دارد؟", a: "بله، تا ۷ روز پس از تحویل." },
      { q: "پرداخت امن است؟", a: "از درگاه معتبر زرین‌پال استفاده می‌شود." },
      { q: "چگونه کد تخفیف بزنم؟", a: "در صفحه سبد یا تسویه کد WELCOME10 را وارد کنید." },
    ];
    for (let i = 0; i < faqs.length; i++) {
      const f = faqs[i]!;
      const existing = await prisma.faq.findFirst({ where: { question: f.q } });
      if (!existing) {
        await prisma.faq.create({
          data: { question: f.q, answer: f.a, sortOrder: i, isPublished: true },
        });
      }
    }
  }

  let footerMenu = await prisma.menu.findFirst({ where: { location: MenuLocation.FOOTER } });
  if (!footerMenu) {
    footerMenu = await prisma.menu.create({ data: { name: "پاورقی", location: MenuLocation.FOOTER } });
    await prisma.menuItem.createMany({
      data: [
        { menuId: footerMenu.id, label: "درباره ما", href: "/page/about", sortOrder: 0 },
        { menuId: footerMenu.id, label: "قوانین", href: "/page/terms", sortOrder: 1 },
        { menuId: footerMenu.id, label: "سوالات", href: "/faq", sortOrder: 2 },
      ],
    });
  }

  const headerMenu = await prisma.menu.findFirst({ where: { location: MenuLocation.HEADER } });
  if (headerMenu) {
    const extra = ["کفش", "دیجیتال"];
    for (let i = 0; i < extra.length; i++) {
      const slug = extra[i] === "کفش" ? "kafsh" : "digital";
      const exists = await prisma.menuItem.findFirst({
        where: { menuId: headerMenu.id, href: `/c/${slug}` },
      });
      if (!exists) {
        await prisma.menuItem.create({
          data: {
            menuId: headerMenu.id,
            label: extra[i]!,
            href: `/c/${slug}`,
            sortOrder: 10 + i,
            categoryId: categories[slug],
          },
        });
      }
    }
  }

  const provinceSlugs = ["tehran", "isfahan", "fars"];
  for (const pslug of provinceSlugs) {
    const province = await prisma.province.findFirst({ where: { slug: pslug } });
    if (!province) continue;
    const zoneName = `ارسال ${province.name}`;
    let zone = await prisma.shippingZone.findFirst({ where: { name: zoneName } });
    if (!zone) zone = await prisma.shippingZone.create({ data: { name: zoneName, isActive: true } });
    const cities = await prisma.city.findMany({ where: { provinceId: province.id } });
    for (const city of cities) {
      await prisma.shippingZoneLocation.upsert({
        where: { zoneId_provinceId_cityId: { zoneId: zone.id, provinceId: province.id, cityId: city.id } },
        create: { zoneId: zone.id, provinceId: province.id, cityId: city.id },
        update: {},
      });
    }
    const method = await prisma.shippingMethod.findFirst({ where: { name: "پست پیشتاز" } });
    if (method) {
      const rate = await prisma.shippingRate.findFirst({ where: { zoneId: zone.id, methodId: method.id } });
      if (!rate) {
        await prisma.shippingRate.create({
          data: {
            zoneId: zone.id,
            methodId: method.id,
            basis: ShippingRateBasis.PRICE,
            minValue: 0,
            maxValue: 999_999_999,
            cost: pslug === "tehran" ? 55_000 : 75_000,
            freeAbove: 1_500_000,
          },
        });
      }
    }
  }

  await seedSampleOrders(prisma);
}

async function seedSampleOrders(prisma: PrismaClient): Promise<void> {
  if ((await prisma.order.count({ where: { number: { startsWith: "DEMO-" } } })) >= 5) return;

  const customer = await prisma.customer.upsert({
    where: { phone: "09120001111" },
    create: { phone: "09120001111", firstName: "علی", lastName: "نمونه" },
    update: {},
  });
  const province = await prisma.province.findFirst({ where: { slug: "tehran" } });
  const city = province
    ? await prisma.city.findFirst({ where: { provinceId: province.id, slug: "tehran-city" } })
    : null;
  if (!province || !city) return;

  let address = await prisma.address.findFirst({ where: { customerId: customer.id, title: "خانه" } });
  if (!address) {
    address = await prisma.address.create({
      data: {
        customerId: customer.id,
        title: "خانه",
        recipientName: "علی نمونه",
        phone: customer.phone,
        provinceId: province.id,
        cityId: city.id,
        line: "خیابان دمو ۱۲",
        isDefault: true,
      },
    });
  }

  const variant = await prisma.productVariant.findFirst({ where: { sku: "SHIRT-RED-M" } });
  if (!variant) return;

  const statuses: OrderStatus[] = [
    OrderStatus.PENDING_PAYMENT,
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
  ];

  for (let i = 0; i < statuses.length; i++) {
    const status = statuses[i]!;
    const number = `DEMO-${1001 + i}`;
    const exists = await prisma.order.findFirst({ where: { number } });
    if (exists) continue;
    const unit = 890_000;
    const shipping = 65_000;
    await prisma.order.create({
      data: {
        number,
        customerId: customer.id,
        phone: customer.phone,
        status,
        subtotal: unit,
        discountTotal: 0,
        shippingTotal: shipping,
        vatTotal: 0,
        grandTotal: unit + shipping,
        shippingMethodName: "پست پیشتاز",
        shippingSnapshot: { method: "پست پیشتاز" },
        addressSnapshot: {
          title: address.title,
          line: address.line,
          city: city.name,
          province: province.name,
        },
        paidAt: status !== OrderStatus.PENDING_PAYMENT ? new Date() : null,
        shippedAt: status === OrderStatus.SHIPPED || status === OrderStatus.DELIVERED ? new Date() : null,
        deliveredAt: status === OrderStatus.DELIVERED ? new Date() : null,
        trackingCode: status === OrderStatus.SHIPPED || status === OrderStatus.DELIVERED ? "DEMO-TRACK-99" : null,
        items: {
          create: {
            productId: variant.productId,
            variantId: variant.id,
            sku: variant.sku,
            productName: "پیراهن مردانه کلاسیک",
            quantity: 1,
            unitPrice: unit,
            lineTotal: unit,
          },
        },
        statusEvents: {
          create: { toStatus: OrderStatus.PENDING_PAYMENT, createdAt: new Date(Date.now() - 86_400_000) },
        },
      },
    });
    const order = await prisma.order.findFirst({ where: { number } });
    if (order && status !== OrderStatus.PENDING_PAYMENT) {
      await prisma.orderStatusEvent.create({
        data: { orderId: order.id, toStatus: status },
      });
    }
  }
}
