import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { findUnknownPlaceholders } from "@/lib/sms/placeholders";
import { syncSmsTemplateEnTranslation } from "@/server/sms/sync-en-sms";
import { allowsSecondaryLocaleSync, syncSmsTemplatePrimaryFromBase } from "@/server/content/sync-primary-locale";
import { logActivity } from "@/server/activity/write";
import { getLocaleMode } from "@/server/settings/locale-mode";

const enSchema = z.object({
  body: z.string().max(2000).optional().nullable(),
});

const schema = z.object({
  body: z.string().min(1).max(2000),
  isActive: z.boolean().optional(),
  en: enSchema.optional(),
});

type Params = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("settings.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const localeMode = await getLocaleMode();
  if (localeMode === "EN_ONLY") {
    const enBody = parsed.data.en?.body?.trim() ?? parsed.data.body.trim();
    if (!enBody) {
      return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
    }
  } else if (!parsed.data.body.trim()) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const row = await prisma.smsTemplate.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  const unknownFa = findUnknownPlaceholders(row.event, parsed.data.body);
  if (unknownFa.length) {
    return NextResponse.json(
      { code: "admin_sms_unknown_placeholder", placeholders: unknownFa },
      { status: 400 },
    );
  }
  const enBody = parsed.data.en?.body;
  if (enBody?.trim()) {
    const unknownEn = findUnknownPlaceholders(row.event, enBody);
    if (unknownEn.length) {
      return NextResponse.json(
        { code: "admin_sms_unknown_placeholder", placeholders: unknownEn },
        { status: 400 },
      );
    }
  }
  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.smsTemplate.update({
      where: { id },
      data: {
        body: parsed.data.body.trim(),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });
    await syncSmsTemplatePrimaryFromBase(tx, localeMode, updated.id, parsed.data.body.trim());
    if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
      await syncSmsTemplateEnTranslation(tx, updated.id, parsed.data.en?.body);
    }
    return updated;
  });
  await logActivity({
    staffId: guard.staff.id,
    action: "update",
    entityType: "sms_template",
    entityId: id,
    diff: { event: row.event },
  });
  const withTranslations = await prisma.smsTemplate.findUnique({
    where: { id: item.id },
    include: { translations: true },
  });
  return NextResponse.json({ item: withTranslations });
});