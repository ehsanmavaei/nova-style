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

export const GET = adminRoute(async () => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.page.findMany({ orderBy: { title: "asc" } });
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.title);
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.page.create({
        data: {
          title: parsed.data.title.trim(),
          body: parsed.data.body.trim(),
          slug,
          seoTitle: parsed.data.seoTitle?.trim() || null,
          seoDescription: parsed.data.seoDescription?.trim() || null,
          isPublished: parsed.data.isPublished ?? false,
        },
      });
      await syncPagePrimaryFromBase(tx, localeMode, created);
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await assertPageLocaleSlugUnique(tx, "en", parsed.data.en?.slug, created.id);
        await syncPageEnTranslation(tx, created.id, parsed.data.en);
      }
      return created;
    });
    await logActivity({
      staffId: guard.staff.id,
      action: "create",
      entityType: "page",
      entityId: item.id,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
});