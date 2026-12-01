import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { faqEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncFaqEnTranslation } from "@/server/content/sync-en";
import { allowsSecondaryLocaleSync, syncFaqPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";
import { logActivity } from "@/server/activity/write";

const schema = z.object({
  question: z.string().min(1).max(500),
  answer: z.string().min(1).max(20000),
  sortOrder: z.number().int().optional(),
  isPublished: z.boolean().optional(),
  en: faqEnPayloadSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("content.manage");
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
  const max = await prisma.faq.aggregate({ _max: { sortOrder: true } });
  const localeMode = await getLocaleMode();
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.faq.create({
      data: {
        question: parsed.data.question.trim(),
        answer: parsed.data.answer.trim(),
        sortOrder: parsed.data.sortOrder ?? (max._max.sortOrder ?? -1) + 1,
        isPublished: parsed.data.isPublished ?? true,
      },
    });
    await syncFaqPrimaryFromBase(tx, localeMode, created);
    if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
      await syncFaqEnTranslation(tx, created.id, parsed.data.en);
    }
    return created;
  });
  await logActivity({
    staffId: guard.staff.id,
    action: "create",
    entityType: "faq",
    entityId: item.id,
  });
  return NextResponse.json({ item }, { status: 201 });
});