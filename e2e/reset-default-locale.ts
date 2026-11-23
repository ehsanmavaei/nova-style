import { PrismaClient } from "@prisma/client";

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await prisma.storeSettings.updateMany({ data: { defaultLocale: "fa" } });
  } finally {
    await prisma.$disconnect();
  }
}

void main();