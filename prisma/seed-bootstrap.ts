import argon2 from "argon2";
import {
  MenuLocation,
  ShippingProvider,
  ShippingRateBasis,
  StaffRole,
  type PrismaClient,
} from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ensureHomepageSectionsExist } from "../src/lib/homepage/default-section-order";
import { requireDeclaredProductionDatabase } from "../scripts/lib/db-guard";
import {
  defaultPermissionsForRole,
  PERMISSION_KEYS,
} from "../src/server/rbac/permissions";

const PLACEHOLDER_PAGES = [
  { slug: "about", title: "درباره ما", body: "معرفی فروشگاه را اینجا بنویسید." },
  { slug: "contact", title: "تماس با ما", body: "راه‌های تماس را اینجا بنویسید." },
  { slug: "terms", title: "قوانین و مقررات", body: "قوانین فروش را اینجا بنویسید." },
  { slug: "privacy", title: "حریم خصوصی", body: "متن حریم خصوصی را اینجا بنویسید." },
  { slug: "returns", title: "رویه بازگشت کالا", body: "شرایط بازگشت کالا را اینجا بنویسید." },
] as const;

const SMS_EVENTS = [
  "OTP",
  "ORDER_PLACED",
  "PAYMENT_FAILED",
  "SHIPPED",
  "DELIVERED",
  "BACK_IN_STOCK",
  "OWNER_NEW_ORDER",
  "OWNER_LOW_STOCK",
  "OWNER_NEEDS_ACTION",
] as const;

const DEFAULT_SMS_BODIES: Record<(typeof SMS_EVENTS)[number], string> = {
  OTP: "کد ورود {storeName}: {code}",
  ORDER_PLACED: "سفارش {orderNumber} ثبت شد. مجموع: {total}. {link}",
  PAYMENT_FAILED: "پرداخت سفارش {orderNumber} ناموفق بود. {link}",
  SHIPPED: "سفارش {orderNumber} ارسال شد. رهگیری: {trackingCode}. {link}",
  DELIVERED: "سفارش {orderNumber} تحویل شد. {link}",
  BACK_IN_STOCK: "{product} موجود شد. {link}",
  OWNER_NEW_ORDER: "سفارش جدید {orderNumber} — {total}",
  OWNER_LOW_STOCK: "موجودی کم: {product} ({sku}) — {quantity}",
  OWNER_NEEDS_ACTION: "سفارش {orderNumber} نیازمند اقدام. {link}",
};

const DEFAULT_SMS_BODIES_EN: Partial<Record<(typeof SMS_EVENTS)[number], string>> = {
  OTP: "{storeName} login code: {code}",
  ORDER_PLACED: "Order {orderNumber} placed. Total: {total}. {link}",
  PAYMENT_FAILED: "Payment failed for order {orderNumber}. {link}",
  SHIPPED: "Order {orderNumber} shipped. Tracking: {trackingCode}. {link}",
  DELIVERED: "Order {orderNumber} delivered. {link}",
  BACK_IN_STOCK: "{product} is back in stock. {link}",
  OWNER_NEW_ORDER: "New order {orderNumber} — {total}",
  OWNER_LOW_STOCK: "Low stock: {product} ({sku}) — {quantity}",
  OWNER_NEEDS_ACTION: "Order {orderNumber} needs action. {link}",
};

type GeoFile = {
  provinces: {
    name: string;
    slug: string;
    cities: { name: string; slug: string }[];
  }[];
};

/** Insert rows that are absent. Never updates an existing row. */
export async function runSeedBootstrap(prisma: PrismaClient): Promise<void> {
  requireDeclaredProductionDatabase();

  const adminPhone = process.env.ADMIN_PHONE?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPhone || !adminPassword) {
    throw new Error("ADMIN_PHONE and ADMIN_PASSWORD must be set for seed");
  }

  for (const key of PERMISSION_KEYS) {
    const existing = await prisma.permission.findUnique({ where: { key } });
    if (!existing) {
      await prisma.permission.create({ data: { key } });
    }
  }

  for (const role of [
    StaffRole.OWNER,
    StaffRole.MANAGER,
    StaffRole.ORDER_HANDLER,
    StaffRole.CONTENT_EDITOR,
  ] as const) {
    const assigned = await prisma.rolePermission.count({ where: { role } });
    if (assigned > 0) continue;
    await prisma.rolePermission.createMany({
      data: defaultPermissionsForRole(role).map((permissionKey) => ({ role, permissionKey })),
    });
  }

  const existingOwner = await prisma.staffUser.findUnique({ where: { phone: adminPhone } });
  if (!existingOwner) {
    const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
    await prisma.staffUser.create({
      data: {
        phone: adminPhone,
        name: "مدیر فروشگاه",
        passwordHash,
        role: StaffRole.OWNER,
        isActive: true,
      },
    });
  }

  const existingSettings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!existingSettings) {
    const configuredName = process.env.STORE_NAME?.trim() ?? "";
    const storeName =
      configuredName || (process.env.NODE_ENV === "production" ? "" : "فروشگاه");
    if (!storeName) {
      throw new Error("STORE_NAME must be set to create store settings");
    }
    await prisma.storeSettings.create({
      data: {
        id: 1,
        storeName,
        ownerPhone: adminPhone,
        paymentTestMode: false,
        primaryColor: "#2563eb",
        accentColor: "#0d9488",
        radius: "0.75rem",
        reservationMinutes: 15,
        unpaidCancelMinutes: 1440,
      },
    });
  }

  for (const event of SMS_EVENTS) {
    const existing = await prisma.smsTemplate.findUnique({ where: { event } });
    if (!existing) {
      const enBody = DEFAULT_SMS_BODIES_EN[event];
      await prisma.smsTemplate.create({
        data: {
          event,
          body: DEFAULT_SMS_BODIES[event],
          isActive: true,
          translations: {
            create: [
              { locale: "fa", body: DEFAULT_SMS_BODIES[event] },
              ...(enBody ? [{ locale: "en" as const, body: enBody }] : []),
            ],
          },
        },
      });
    }
  }

  const geoPath = path.join(__dirname, "data", "iran-geo.json");
  const raw = await readFile(geoPath, "utf-8");
  const geo = JSON.parse(raw) as GeoFile;

  for (const p of geo.provinces) {
    let province = await prisma.province.findUnique({ where: { slug: p.slug } });
    if (!province) {
      province = await prisma.province.create({ data: { name: p.name, slug: p.slug } });
    }
    for (const c of p.cities) {
      const city = await prisma.city.findUnique({
        where: { provinceId_slug: { provinceId: province.id, slug: c.slug } },
      });
      if (!city) {
        await prisma.city.create({
          data: { provinceId: province.id, name: c.name, slug: c.slug },
        });
      }
    }
  }

  await ensureHomepageSectionsExist(prisma);
  await ensureDefaultShipping(prisma);
  await ensurePlaceholderPages(prisma);
  await ensureDefaultMenus(prisma);
}

async function ensureDefaultShipping(prisma: PrismaClient): Promise<void> {
  const existingMethod = await prisma.shippingMethod.findFirst({ select: { id: true } });
  if (existingMethod) return;

  const method = await prisma.shippingMethod.create({
    data: {
      name: "ارسال استاندارد",
      provider: ShippingProvider.CUSTOM,
      isActive: true,
      sortOrder: 0,
    },
  });
  const zone = await prisma.shippingZone.create({
    data: { name: "سراسر کشور", isActive: true },
  });
  const provinces = await prisma.province.findMany({ select: { id: true } });
  if (provinces.length > 0) {
    await prisma.shippingZoneLocation.createMany({
      data: provinces.map((province) => ({
        zoneId: zone.id,
        provinceId: province.id,
        cityId: null,
      })),
    });
  }
  await prisma.shippingRate.create({
    data: {
      zoneId: zone.id,
      methodId: method.id,
      basis: ShippingRateBasis.PRICE,
      minValue: 0,
      maxValue: 999_999_999,
      cost: 0,
    },
  });
}

async function ensurePlaceholderPages(prisma: PrismaClient): Promise<void> {
  for (const page of PLACEHOLDER_PAGES) {
    const existing = await prisma.page.findUnique({ where: { slug: page.slug } });
    if (existing) continue;
    await prisma.page.create({
      data: {
        slug: page.slug,
        title: page.title,
        body: page.body,
        isPublished: true,
      },
    });
  }
}

async function ensureDefaultMenus(prisma: PrismaClient): Promise<void> {
  const header = await prisma.menu.findFirst({ where: { location: MenuLocation.HEADER } });
  if (!header) {
    const menu = await prisma.menu.create({
      data: { name: "سربرگ", location: MenuLocation.HEADER },
    });
    await prisma.menuItem.createMany({
      data: PLACEHOLDER_PAGES.map((page, index) => ({
        menuId: menu.id,
        label: page.title,
        href: `/page/${page.slug}`,
        sortOrder: index,
      })),
    });
  }

  const footer = await prisma.menu.findFirst({ where: { location: MenuLocation.FOOTER } });
  if (!footer) {
    const menu = await prisma.menu.create({
      data: { name: "پاورقی", location: MenuLocation.FOOTER },
    });
    const group = await prisma.menuItem.create({
      data: { menuId: menu.id, label: "صفحات", href: "#", sortOrder: 0 },
    });
    await prisma.menuItem.createMany({
      data: PLACEHOLDER_PAGES.map((page, index) => ({
        menuId: menu.id,
        parentId: group.id,
        label: page.title,
        href: `/page/${page.slug}`,
        sortOrder: index,
      })),
    });
  }
}
