import { prisma } from "@/server/db/prisma";
import { logActivity } from "@/server/activity/write";
import { clearStoreThemeCache, type StoreTheme } from "./store-settings";

export async function updateStoreTheme(
  data: StoreTheme,
  staffId: string,
): Promise<void> {
  const before = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  await prisma.storeSettings.update({
    where: { id: 1 },
    data: {
      primaryColor: data.primaryColor,
      accentColor: data.accentColor,
      radius: data.radius,
    },
  });
  clearStoreThemeCache();
  await logActivity({
    staffId,
    action: "update",
    entityType: "store_settings",
    entityId: "1",
    diff: {
      before: before
        ? {
            primaryColor: before.primaryColor,
            accentColor: before.accentColor,
            radius: before.radius,
          }
        : null,
      after: data,
    },
  });
}
