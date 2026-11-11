import { BannerPlacement } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const upsertSchema = z.object({
  title: z.string().min(1).max(200),
  imageKey: z.string().min(1).max(500),
  mobileImageKey: z.string().max(500).optional(),
  link: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
  placement: z.nativeEnum(BannerPlacement),
});

export async function GET(): Promise<NextResponse> {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.banner.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
}

export async function POST(req: Request): Promise<NextResponse> {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const item = await prisma.banner.create({
    data: {
      title: parsed.data.title.trim(),
      imageKey: parsed.data.imageKey.trim(),
      mobileImageKey: parsed.data.mobileImageKey?.trim() || null,
      link: parsed.data.link?.trim() || null,
      sortOrder: parsed.data.sortOrder ?? 0,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      isActive: parsed.data.isActive ?? true,
      placement: parsed.data.placement,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
