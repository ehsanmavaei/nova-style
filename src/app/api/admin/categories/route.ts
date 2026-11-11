import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { t } from "@/lib/i18n";

const writeSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().max(5000).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(): Promise<NextResponse> {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { parent: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ items: rows });
}

export async function POST(req: Request): Promise<NextResponse> {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = writeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const row = await prisma.category.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        parentId: parsed.data.parentId ?? null,
        description: parsed.data.description?.trim() || null,
        sortOrder: parsed.data.sortOrder ?? 0,
        isActive: parsed.data.isActive ?? true,
      },
    });
    return NextResponse.json({ item: row }, { status: 201 });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.duplicateSlug") }, { status: 409 });
  }
}
