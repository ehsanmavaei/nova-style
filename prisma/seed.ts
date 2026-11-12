import argon2 from "argon2";
import { HomepageSectionType, StaffRole } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  defaultPermissionsForRole,
  PERMISSION_KEYS,
} from "../src/server/rbac/permissions";
import { seedNovaStyle } from "./seed-nova-style";
import { prisma } from "../src/server/db/prisma";

async function main(): Promise<void> {
  const adminPhone = process.env.ADMIN_PHONE;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPhone || !adminPassword) {
    throw new Error("ADMIN_PHONE and ADMIN_PASSWORD must be set for seed");
  }

  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({
      where: { key },
      create: { key },
      update: {},
    });
  }

  for (const role of [
    StaffRole.OWNER,
    StaffRole.MANAGER,
    StaffRole.ORDER_HANDLER,
    StaffRole.CONTENT_EDITOR,
  ] as const) {
    const keys = defaultPermissionsForRole(role);
    for (const permissionKey of keys) {
      await prisma.rolePermission.upsert({
        where: {
          role_permissionKey: { role, permissionKey },
        },
        create: { role, permissionKey },
        update: {},
      });
    }
  }

  const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
  await prisma.staffUser.upsert({
    where: { phone: adminPhone },
    create: {
      phone: adminPhone,
      name: "مدیر فروشگاه",
      passwordHash,
      role: StaffRole.OWNER,
    },
    update: {
      passwordHash,
      role: StaffRole.OWNER,
      isActive: true,
      deletedAt: null,
    },
  });

  await prisma.storeSettings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      storeName: "فروشگاه نوا استایل | Nova Style",
      supportPhone: "031-61930030",
      ownerPhone: adminPhone,
      primaryColor: "#111d3e",
      accentColor: "#5b6489",
      radius: "1rem",
      paymentTestMode: true,
      freeShippingThreshold: 2_000_000,
      reservationMinutes: 15,
    },
    update: {
      freeShippingThreshold: 2_000_000,
      reservationMinutes: 15,
    },
  });

  const smsEvents = [
    "OTP",
    "ORDER_PLACED",
    "PAYMENT_FAILED",
    "SHIPPED",
    "DELIVERED",
    "BACK_IN_STOCK",
    "OWNER_NEW_ORDER",
    "OWNER_LOW_STOCK",
    "OWNER_NEEDS_ACTION",
  ];
  for (const event of smsEvents) {
    const body =
      event === "ORDER_PLACED"
        ? "سفارش {number} ثبت شد."
        : event === "PAYMENT_FAILED"
          ? "پرداخت سفارش {number} ناموفق بود."
          : event === "SHIPPED"
            ? "سفارش {number} ارسال شد. رهگیری: {tracking}"
            : event === "DELIVERED"
              ? "سفارش {number} تحویل شد."
              : event === "OWNER_NEW_ORDER"
                ? "سفارش جدید {number}"
                : event === "BACK_IN_STOCK"
                  ? "{product} موجود شد."
                  : `رویداد ${event}`;
    await prisma.smsTemplate.upsert({
      where: { event },
      create: { event, body, isActive: true },
      update: { body, isActive: true },
    });
  }

  const geoPath = path.join(__dirname, "data", "iran-geo.json");
  const raw = await readFile(geoPath, "utf-8");
  const geo = JSON.parse(raw) as {
    provinces: {
      name: string;
      slug: string;
      cities: { name: string; slug: string }[];
    }[];
  };

  for (const p of geo.provinces) {
    const province = await prisma.province.upsert({
      where: { slug: p.slug },
      create: { name: p.name, slug: p.slug },
      update: { name: p.name },
    });
    for (const c of p.cities) {
      await prisma.city.upsert({
        where: {
          provinceId_slug: { provinceId: province.id, slug: c.slug },
        },
        create: {
          provinceId: province.id,
          name: c.name,
          slug: c.slug,
        },
        update: { name: c.name },
      });
    }
  }

  const sectionOrder: HomepageSectionType[] = [
    HomepageSectionType.BANNER,
    HomepageSectionType.CATEGORIES,
    HomepageSectionType.FEATURED,
    HomepageSectionType.BESTSELLERS,
    HomepageSectionType.DISCOUNTED,
    HomepageSectionType.NEW_ARRIVALS,
    HomepageSectionType.BRANDS,
    HomepageSectionType.TRUST,
    HomepageSectionType.NEWSLETTER,
    HomepageSectionType.SOCIAL,
  ];
  let order = 0;
  for (const type of sectionOrder) {
    const existing = await prisma.homepageSection.findFirst({ where: { type } });
    if (!existing) {
      await prisma.homepageSection.create({
        data: { type, sortOrder: order, isVisible: true, config: {} },
      });
    }
    order += 1;
  }

  await seedNovaStyle(prisma);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
