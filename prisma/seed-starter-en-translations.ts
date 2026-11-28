import type { PrismaClient } from "@prisma/client";
import { normalizeEnglishSearchName } from "../src/lib/persian/normalize-text";
import { STARTER_PRODUCT_SLUGS } from "./starter-catalog-slugs";

const EN_PRODUCTS: Record<(typeof STARTER_PRODUCT_SLUGS)[number], { name: string; short: string; desc: string }> = {
  "shomiz-linen-krem": {
    name: "Cream linen blouse",
    short: "Soft linen blouse for daily wear.",
    desc: "A relaxed everyday blouse with a soft linen weave.",
  },
  "daman-plise-abi": {
    name: "Blue pleated skirt",
    short: "Pleated skirt for occasions.",
    desc: "A pleated skirt suited for gatherings and events.",
  },
  "manto-koton-meshki": {
    name: "Black cotton coat",
    short: "Structured cotton coat.",
    desc: "A formal coat with clean tailoring.",
  },
  "tshirt-panbe-zanane": {
    name: "Women's cotton T-shirt",
    short: "Lightweight cotton tee.",
    desc: "A breathable tee for warm days.",
  },
  "shalvar-rahat-zanane": {
    name: "Women's lounge pants",
    short: "Comfortable home pants.",
    desc: "Relaxed pants for home and leisure.",
  },
  "pirahan-mardane-sefid": {
    name: "Men's white dress shirt",
    short: "Classic cotton shirt.",
    desc: "A crisp shirt for office and formal wear.",
  },
  "shalvar-jean-tire": {
    name: "Dark denim jeans",
    short: "Dark wash denim.",
    desc: "Durable jeans with a deep indigo tone.",
  },
  "kapson-sport-coal": {
    name: "Charcoal sport jacket",
    short: "Warm autumn jacket.",
    desc: "A insulated jacket for cool weather.",
  },
  "tshirt-chap-mardane": {
    name: "Men's graphic T-shirt",
    short: "Minimal print tee.",
    desc: "Cotton tee with a minimal graphic.",
  },
  "kafsh-mardane-casual": {
    name: "Men's casual shoes",
    short: "Light everyday shoes.",
    desc: "Comfortable casual footwear for daily use.",
  },
  "kafsh-zanane-raho": {
    name: "Women's comfort shoes",
    short: "Walking-friendly shoes.",
    desc: "Supportive shoes for long walks.",
  },
  "hoodi-bache-sorati": {
    name: "Kids' pink hoodie",
    short: "Soft kids' hoodie.",
    desc: "A cozy hoodie for children ages 4–12.",
  },
  "shalvar-bache-khaki": {
    name: "Kids' khaki trousers",
    short: "Play and school pants.",
    desc: "Hard-wearing trousers for school and play.",
  },
  "kolah-aksesuar-baf": {
    name: "Knit beanie",
    short: "Warm winter beanie.",
    desc: "A lightweight, warm knit hat.",
  },
};

export async function seedStarterEnTranslations(prisma: PrismaClient): Promise<void> {
  for (const slug of STARTER_PRODUCT_SLUGS) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (!product) continue;
    const copy = EN_PRODUCTS[slug];
    if (!copy) continue;
    await prisma.productTranslation.upsert({
      where: { productId_locale: { productId: product.id, locale: "en" } },
      create: {
        productId: product.id,
        locale: "en",
        name: copy.name,
        shortDescription: copy.short,
        description: copy.desc,
        normalizedName: normalizeEnglishSearchName(copy.name),
      },
      update: {
        name: copy.name,
        shortDescription: copy.short,
        description: copy.desc,
        normalizedName: normalizeEnglishSearchName(copy.name),
      },
    });
  }
}