import "dotenv/config";

import { runSeedBootstrap } from "./seed-bootstrap";
import { prisma } from "../src/server/db/prisma";

async function main(): Promise<void> {
  await runSeedBootstrap(prisma);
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