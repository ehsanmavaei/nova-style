import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { isAllowedCategoryIconName } from "@/lib/catalog/category-icons";
import { slugifyPersian } from "@/lib/catalog/slug";
import { assertCanEnableHomeCard } from "@/server/catalog/category-home-cards";
import { revalidateCategoryStorefront } from "@/server/cache/invalidate-categories";
import { upsertCategoryFaTranslation } from "@/server/content/sync-fa";

const writeSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().max(5000).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  iconName: z
    .string()
    .max(64)
    .nullable()
    .optional()
    .refine((v) => v == null || v === "" || isAllowedCategoryIconName(v), {
      message: "icon",
    }),
  showInHomeStripWhenEmpty: z.boolean().optional(),
  showInHomeCards: z.boolean().optional(),
});

export const GET = adminRoute(async () => {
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
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = writeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  const homeCards = parsed.data.showInHomeCards ?? false;
  const limit = await assertCanEnableHomeCard(homeCards);
  if (!limit.ok) {
    return NextResponse.json({ error: limit.error }, { status: 400 });
  }
  try {
    const iconName = parsed.data.iconName?.trim() || null;
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: {
          name: parsed.data.name.trim(),
          slug,
          parentId: parsed.data.parentId ?? null,
          description: parsed.data.description?.trim() || null,
          sortOrder: parsed.data.sortOrder ?? 0,
          isActive: parsed.data.isActive ?? true,
          iconName: iconName && isAllowedCategoryIconName(iconName) ? iconName : null,
          showInHomeStripWhenEmpty: parsed.data.showInHomeStripWhenEmpty ?? false,
          showInHomeCards: homeCards,
        },
      });
      await upsertCategoryFaTranslation(tx, {
        id: created.id,
        name: created.name,
        description: created.description,
        slug: created.slug,
      });
      return created;
    });
    revalidateCategoryStorefront();
    return NextResponse.json({ item: row }, { status: 201 });
  } catch {
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});
