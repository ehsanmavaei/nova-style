import { PrismaClient } from "@prisma/client";
import { upsertHomepageSectionsToDefault } from "../src/lib/homepage/default-section-order";

const prisma = new PrismaClient();

async function main() {
  await upsertHomepageSectionsToDefault(prisma);
  console.log("Homepage sections reset to DEFAULT_HOMEPAGE_SECTION_ORDER (all visible).");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });