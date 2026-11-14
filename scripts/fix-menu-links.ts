/**
 * Idempotent menu + page fixes (safe on production; no menu deletes).
 * Run: npx tsx --env-file=.env scripts/fix-menu-links.ts
 * Prod: node /app/scripts/fix-menu-links.prod.cjs  (inside app container)
 */
import { MenuLocation } from "@prisma/client";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PAGE_DEFS = [
  {
    slug: "contact",
    title: "تماس با ما",
    body: "برای پشتیبانی سفارش و ارسال با تیم نوا استایل از طریق فرم تماس یا تلفن فروشگاه در اصفهان در تماس باشید.",
    seoTitle: "تماس با نوا استایل",
  },
  {
    slug: "shopping-guide",
    title: "راهنمای خرید",
    body: "برای انتخاب سایز، ثبت سفارش و پیگیری ارسال پوشاک، مراحل راهنمای خرید نوا استایل را دنبال کنید.",
  },
  {
    slug: "product-report",
    title: "گزارش ایراد در محصول",
    body: "در صورت مشاهده ایراد در دوخت، رنگ یا سایز پوشاک، شماره سفارش و توضیح کوتاه را برای پشتیبانی ارسال کنید.",
  },
] as const;

/** label (trimmed) → new href when item still has a known stale href */
const MENU_LINK_FIXES: Array<{ location: MenuLocation; label: string; fromHrefs: string[]; href: string }> = [
  { location: MenuLocation.HEADER, label: "راهنمای خرید", fromHrefs: ["/faq", "/page/about"], href: "/page/shopping-guide" },
  { location: MenuLocation.HEADER, label: "تماس با ما", fromHrefs: ["/page/about"], href: "/page/contact" },
  { location: MenuLocation.FOOTER, label: "راهنمای خرید", fromHrefs: ["/faq"], href: "/page/shopping-guide" },
  { location: MenuLocation.FOOTER, label: "گزارش ایراد در محصول", fromHrefs: ["/page/about"], href: "/page/product-report" },
  { location: MenuLocation.FOOTER, label: "شلوار زنانه", fromHrefs: ["/c/lebas-zanane"], href: "/c/pants" },
  { location: MenuLocation.FOOTER, label: "مانتو و شومیز", fromHrefs: ["/c/lebas-zanane"], href: "/c/jacket" },
];

async function upsertPages(): Promise<number> {
  let n = 0;
  for (const p of PAGE_DEFS) {
    const before = await prisma.page.findUnique({ where: { slug: p.slug } });
    await prisma.page.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        title: p.title,
        body: p.body,
        isPublished: true,
        seoTitle: "seoTitle" in p ? p.seoTitle : undefined,
      },
      update: {
        title: p.title,
        body: p.body,
        isPublished: true,
        ...("seoTitle" in p ? { seoTitle: p.seoTitle } : {}),
      },
    });
    if (!before) n += 1;
  }
  return n;
}

async function fixMenuLinks(): Promise<number> {
  let n = 0;
  for (const fix of MENU_LINK_FIXES) {
    const menu = await prisma.menu.findFirst({ where: { location: fix.location } });
    if (!menu) continue;
    const items = await prisma.menuItem.findMany({
      where: { menuId: menu.id, label: fix.label, href: { in: fix.fromHrefs } },
    });
    if (items.length === 0) continue;
    await prisma.menuItem.updateMany({
      where: { id: { in: items.map((i) => i.id) } },
      data: { href: fix.href },
    });
    n += items.length;
  }
  return n;
}

async function main(): Promise<void> {
  const pagesCreated = await upsertPages();
  const menuRows = await fixMenuLinks();
  console.log(`fix-menu-links: pages newly created=${pagesCreated}, menu rows updated=${menuRows}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });