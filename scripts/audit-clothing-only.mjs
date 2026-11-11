import { PrismaClient } from "@prisma/client";

const bad =
  /دیجیتال|خانه و آشپزخانه|کالای دیجیتال|هدفون|پاوربانک|قابلمه|poshak|digital|khane|namune|WELCOME10/i;
const legacySlugs = ["poshak", "kafsh", "aksesuar", "digital", "khane", "namune"];

const prisma = new PrismaClient();

const cats = await prisma.category.findMany({ select: { slug: true, name: true } });
const badCats = cats.filter((c) => legacySlugs.includes(c.slug) || bad.test(c.name));
const prods = await prisma.product.findMany({ select: { slug: true, name: true, description: true } });
const badProds = prods.filter(
  (p) => bad.test(`${p.name}${p.description ?? ""}`) || legacySlugs.includes(p.slug),
);
const disc = await prisma.discount.findMany({ select: { code: true } });
const badDisc = disc.filter((d) => d.code === "WELCOME10");
const banners = await prisma.banner.findMany({ select: { title: true, link: true } });
const badBanners = banners.filter((b) => bad.test(`${b.title ?? ""}${b.link ?? ""}`));
const faqs = await prisma.faq.findMany({ select: { question: true, answer: true } });
const badFaqs = faqs.filter((f) => bad.test(`${f.question}${f.answer}`));
const pages = await prisma.page.findMany({ select: { slug: true, title: true, body: true } });
const badPages = pages.filter((p) => bad.test(`${p.title}${p.body}`));

const ok =
  !badCats.length &&
  !badProds.length &&
  !badDisc.length &&
  !badBanners.length &&
  !badFaqs.length &&
  !badPages.length;

console.log(
  JSON.stringify(
    {
      categories: cats.length,
      products: prods.length,
      badCats,
      badProds: badProds.map((p) => p.slug),
      badDisc,
      badBanners,
      badFaqs,
      badPages: badPages.map((p) => p.slug),
      ok,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();
process.exit(ok ? 0 : 1);
