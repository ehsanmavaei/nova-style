import { MenuLocation } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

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
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx): Promise<NextResponse> {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const item = await prisma.menu.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location } : {}),
      },
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<NextResponse> {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id: menuId } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const menu = await prisma.menu.findUnique({ where: { id: menuId } });
  if (!menu) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  const item = await prisma.menuItem.create({
    data: {
      menuId,
      label: parsed.data.label.trim(),
      href: parsed.data.href.trim(),
      parentId: parsed.data.parentId ?? null,
      categoryId: parsed.data.categoryId ?? null,
      sortOrder: parsed.data.sortOrder ?? 0,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
