import "dotenv/config";

process.env.SEED_LOCAL_STORAGE ??= "1";

import { requireNonProduction } from "../scripts/lib/db-guard";
import { runSeedStarterCatalog } from "./seed-starter-catalog";
import { prisma } from "../src/server/db/prisma";

async function main(): Promise<void> {
  await requireNonProduction({ confirm: false });
  await runSeedStarterCatalog(prisma);
  console.log("Starter catalog seed complete.");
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