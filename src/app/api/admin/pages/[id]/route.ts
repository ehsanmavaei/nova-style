import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { slugifyPersian } from "@/lib/catalog/slug";
import { pageEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncPageEnTranslation } from "@/server/content/sync-en";
import { assertPageLocaleSlugUnique, LocaleSlugConflictError } from "@/server/content/locale-slug-conflict";
import { allowsSecondaryLocaleSync, syncPagePrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";
import { logActivity } from "@/server/activity/write";

const schema = z.object({
  title: z.string().min(1).max(300),
  body: z.string().min(1).max(50000),
  slug: z.string().min(1).max(200).optional(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  isPublished: z.boolean().optional(),
  en: pageEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  const item = await prisma.page.findUnique({ where: { id }, include: { translations: true } });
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.title);
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.page.update({
        where: { id },
        data: {
          title: parsed.data.title.trim(),
          body: parsed.data.body.trim(),
          slug,
          seoTitle: parsed.data.seoTitle?.trim() || null,
          seoDescription: parsed.data.seoDescription?.trim() || null,
          ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
        },
      });
      await syncPagePrimaryFromBase(tx, localeMode, updated);
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await assertPageLocaleSlugUnique(tx, "en", parsed.data.en?.slug, updated.id);
        await syncPageEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    await logActivity({
      staffId: guard.staff.id,
      action: "update",
      entityType: "page",
      entityId: id,
    });
    return NextResponse.json({ item });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  try {
    await prisma.page.delete({ where: { id } });
    await logActivity({
      staffId: guard.staff.id,
      action: "delete",
      entityType: "page",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});