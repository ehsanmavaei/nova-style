import { adminRoute } from "@/lib/api/admin-route";
import { MenuLocation } from "@prisma/client";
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
  name: z.string().min(1).max(120).optional(),
  location: z.nativeEnum(MenuLocation).optional(),
});

const itemSchema = z.object({
  label: z.string().min(1).max(120),
  href: z.string().min(1).max(500),
  parentId: z.string().uuid().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  en: menuItemEnPayloadSchema,
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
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
  try {
    const item = await prisma.menu.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location } : {}),
      },
    });
    revalidateStoreShell();
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const POST = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id: menuId } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  if (!isValidMenuHref(parsed.data.href)) {
    return NextResponse.json({ code: "menu_href_invalid" }, { status: 400 });
  }
  const menu = await prisma.menu.findUnique({ where: { id: menuId } });
  if (!menu) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  if (parsed.data.parentId) {
    const parent = await prisma.menuItem.findFirst({
      where: { id: parsed.data.parentId, menuId },
    });
    if (!parent) {
      return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
    }
  }
  const maxOrder = await prisma.menuItem.aggregate({
    where: { menuId, parentId: parsed.data.parentId ?? null },
    _max: { sortOrder: true },
  });
  const nextOrder = parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? -1) + 1;
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.menuItem.create({
      data: {
        menuId,
        label: parsed.data.label.trim(),
        href: parsed.data.href.trim(),
        parentId: parsed.data.parentId ?? null,
        categoryId: parsed.data.categoryId ?? null,
        sortOrder: nextOrder,
        isActive: parsed.data.isActive ?? true,
      },
    });
    await upsertMenuItemFaTranslation(tx, created);
    if (parsed.data.en !== undefined) {
      await syncMenuItemEnTranslation(tx, created.id, parsed.data.en);
    }
    return created;
  });
  revalidateStoreShell();
  return NextResponse.json({ item }, { status: 201 });
});
