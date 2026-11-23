import { adminRoute } from "@/lib/api/admin-route";
import { HomepageSectionType } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const sectionPatch = z.object({
  id: z.string().uuid(),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().optional(),
});

const patchSchema = z.object({
  sections: z.array(sectionPatch).min(1),
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
});

export const PATCH = adminRoute(async (req: Request) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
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
  await prisma.$transaction(
    parsed.data.sections.map((s) =>
      prisma.homepageSection.update({
        where: { id: s.id },
        data: {
          ...(s.sortOrder !== undefined ? { sortOrder: s.sortOrder } : {}),
          ...(s.isVisible !== undefined ? { isVisible: s.isVisible } : {}),
        },
      }),
    ),
  );
  revalidateTag("homepage");
  revalidatePath("/");
  const items = await prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const schema = z.object({
    type: z.nativeEnum(HomepageSectionType),
    sortOrder: z.number().int().optional(),
    isVisible: z.boolean().optional(),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const item = await prisma.homepageSection.create({
    data: {
      type: parsed.data.type,
      sortOrder: parsed.data.sortOrder ?? 0,
      isVisible: parsed.data.isVisible ?? true,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
});
