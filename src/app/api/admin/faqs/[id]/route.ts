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

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  const item = await prisma.faq.findUnique({ where: { id }, include: { translations: true } });
  if (!item) return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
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
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.faq.update({
        where: { id },
        data: {
          question: parsed.data.question.trim(),
          answer: parsed.data.answer.trim(),
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
          ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
        },
      });
      await syncFaqPrimaryFromBase(tx, localeMode, updated);
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await syncFaqEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    await logActivity({
      staffId: guard.staff.id,
      action: "update",
      entityType: "faq",
      entityId: id,
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  try {
    await prisma.faq.delete({ where: { id } });
    await logActivity({
      staffId: guard.staff.id,
      action: "delete",
      entityType: "faq",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});