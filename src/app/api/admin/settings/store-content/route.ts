import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { storeSettingsEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncStoreSettingsEnTranslation } from "@/server/content/sync-en";
import { allowsSecondaryLocaleSync, syncStoreSettingsPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";
import { logActivity } from "@/server/activity/write";
import { revalidateStoreShell } from "@/server/cache/invalidate-store-shell";

const schema = z.object({
  storeName: z.string().min(1).max(200),
  address: z.string().max(500).optional().nullable(),
  defaultSeoTitle: z.string().max(500).optional().nullable(),
  defaultSeoDescription: z.string().max(1000).optional().nullable(),
  maintenanceMessage: z.string().max(2000).optional().nullable(),
  en: storeSettingsEnPayloadSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("settings.manage");
  if (!guard.ok) return guard.response;
  const item = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    include: { translations: true },
  });
  if (!item) return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request) => {
  const guard = await requireStaff("settings.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const localeMode = await getLocaleMode();
  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.storeSettings.update({
      where: { id: 1 },
      data: {
        storeName: parsed.data.storeName.trim(),
        address: parsed.data.address?.trim() || null,
        defaultSeoTitle: parsed.data.defaultSeoTitle?.trim() || null,
        defaultSeoDescription: parsed.data.defaultSeoDescription?.trim() || null,
        maintenanceMessage: parsed.data.maintenanceMessage?.trim() || null,
      },
    });
    await syncStoreSettingsPrimaryFromBase(tx, localeMode, updated);
    if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
      await syncStoreSettingsEnTranslation(tx, updated.id, parsed.data.en);
    }
    return updated;
  });
  revalidateStoreShell();
  await logActivity({
    staffId: guard.staff.id,
    action: "update",
    entityType: "store_settings",
    entityId: "1",
  });
  return NextResponse.json({ item });
});