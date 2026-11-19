/**
 * Legacy Nova Style demo catalog (destructive). Manual only — not used in prod-init or db:seed.
 */
import "dotenv/config";

import { requireNonProduction } from "../scripts/lib/db-guard";
import { seedNovaStyle } from "./seed-nova-style";
import { prisma } from "../src/server/db/prisma";

async function main(): Promise<void> {
  await requireNonProduction({ confirm: true });
  await seedNovaStyle(prisma);
  console.log("Nova Style demo seed complete.");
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