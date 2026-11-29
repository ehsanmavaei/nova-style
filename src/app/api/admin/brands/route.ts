import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { upsertBrandFaTranslation } from "@/server/content/sync-fa";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  isActive: z.boolean().optional(),
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const items = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("brands.write");
  if (!guard.ok) {
    return guard.response;
  }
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.brand.create({
        data: {
          name: parsed.data.name.trim(),
          slug,
          description: parsed.data.description?.trim() || null,
          isActive: parsed.data.isActive ?? true,
        },
      });
      await upsertBrandFaTranslation(tx, {
        id: created.id,
        name: created.name,
        description: created.description,
        slug: created.slug,
      });
      return created;
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});
