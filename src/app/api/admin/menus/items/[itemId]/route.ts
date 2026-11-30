import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { revalidateStoreShell } from "@/server/cache/invalidate-store-shell";
import { isValidMenuHref, menuHrefErrorKey } from "@/lib/admin/menu-href";
import { t } from "@/lib/i18n";
import { upsertMenuItemFaTranslation } from "@/server/content/sync-fa";
import { menuItemEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncMenuItemEnTranslation } from "@/server/content/sync-en";

const patchSchema = z.object({
  label: z.string().min(1).max(120).optional(),
  href: z.string().min(1).max(500).optional(),
  parentId: z.string().uuid().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  en: menuItemEnPayloadSchema,
});

type Ctx = { params: Promise<{ itemId: string }> };

export const GET = adminRoute(async (_req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { itemId } = await ctx.params;
  const item = await prisma.menuItem.findUnique({
    where: { id: itemId },
    include: { translations: true },
  });
  if (!item) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ item });
});

export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { itemId } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const existing = await prisma.menuItem.findUnique({ where: { id: itemId } });
  if (!existing) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }

  if (parsed.data.href !== undefined && !isValidMenuHref(parsed.data.href)) {
    return NextResponse.json({ code: "menu_href_invalid" }, { status: 400 });
  }

  if (parsed.data.parentId) {
    if (parsed.data.parentId === itemId) {
      return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
    }
    const parent = await prisma.menuItem.findFirst({
      where: { id: parsed.data.parentId, menuId: existing.menuId },
    });
    if (!parent) {
      return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
    }
  }

  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.menuItem.update({
      where: { id: itemId },
      data: {
        ...(parsed.data.label !== undefined ? { label: parsed.data.label.trim() } : {}),
        ...(parsed.data.href !== undefined ? { href: parsed.data.href.trim() } : {}),
        ...(parsed.data.parentId !== undefined ? { parentId: parsed.data.parentId } : {}),
        ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });
    await upsertMenuItemFaTranslation(tx, updated);
    if (parsed.data.en !== undefined) {
      await syncMenuItemEnTranslation(tx, updated.id, parsed.data.en);
    }
    return updated;
  });
  revalidateStoreShell();
  return NextResponse.json({ item });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { itemId } = await ctx.params;
  const existing = await prisma.menuItem.findUnique({ where: { id: itemId } });
  if (!existing) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  await prisma.$transaction([
    prisma.menuItem.deleteMany({ where: { parentId: itemId } }),
    prisma.menuItem.delete({ where: { id: itemId } }),
  ]);
  revalidateStoreShell();
  return NextResponse.json({ ok: true });
});