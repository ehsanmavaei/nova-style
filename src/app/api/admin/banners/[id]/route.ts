import { BannerPlacement } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  imageKey: z.string().min(1).max(500).optional(),
  mobileImageKey: z.string().max(500).optional().nullable(),
  link: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
  placement: z.nativeEnum(BannerPlacement).optional(),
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
    const item = await prisma.banner.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title.trim() } : {}),
        ...(parsed.data.imageKey !== undefined ? { imageKey: parsed.data.imageKey.trim() } : {}),
        ...(parsed.data.mobileImageKey !== undefined
          ? { mobileImageKey: parsed.data.mobileImageKey?.trim() || null }
          : {}),
        ...(parsed.data.link !== undefined ? { link: parsed.data.link?.trim() || null } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        ...(parsed.data.startsAt !== undefined
          ? { startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null }
          : {}),
        ...(parsed.data.endsAt !== undefined
          ? { endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }
          : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.placement !== undefined ? { placement: parsed.data.placement } : {}),
      },
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx): Promise<NextResponse> {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    await prisma.banner.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
}
