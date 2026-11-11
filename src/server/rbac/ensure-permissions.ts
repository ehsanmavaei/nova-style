import { prisma } from "@/server/db/prisma";
import { PERMISSION_KEYS } from "./permissions";

export async function ensurePermissionKeysSeeded(): Promise<void> {
  const count = await prisma.permission.count();
  if (count > 0) {
    return;
  }
  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({
      where: { key },
      create: { key },
      update: {},
    });
  }
}
