import "dotenv/config";
import { prisma } from "../src/server/db/prisma";
import { syncSmsTemplates } from "../src/server/sms/sync-sms-templates";

async function main() {
  const result = await syncSmsTemplates(prisma);
  console.log(
    `SmsTemplate bootstrap: createdTemplates=${result.createdTemplates} createdFaTranslations=${result.createdFaTranslations}`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect().finally(() => process.exit(1));
  });