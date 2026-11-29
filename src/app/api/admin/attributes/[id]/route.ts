import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import {
  upsertAttributeFaTranslation,
  upsertAttributeValueFaTranslation,
} from "@/server/content/sync-fa";

const valueSchema = z.object({
  id: z.string().uuid().optional(),
  value: z.string().min(1).max(120),
  slug: z.string().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
});

const schema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
  values: z.array(valueSchema).optional(),
});

type Params = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("attributes.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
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
  const attr = await prisma.attribute.findUnique({ where: { id }, include: { values: true } });
  if (!attr) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    const updatedAttr = await tx.attribute.update({
      where: { id },
      data: {
        name: parsed.data.name.trim(),
        slug,
        sortOrder: parsed.data.sortOrder,
      },
    });
    await upsertAttributeFaTranslation(tx, updatedAttr);
    if (parsed.data.values) {
      const keep = new Set(parsed.data.values.map((v) => v.id).filter(Boolean) as string[]);
      for (const old of attr.values) {
        if (!keep.has(old.id)) {
          await tx.attributeValue.delete({ where: { id: old.id } });
        }
      }
      for (const [idx, v] of parsed.data.values.entries()) {
        const data = {
          value: v.value.trim(),
          slug: v.slug?.trim() || slugifyPersian(v.value),
          sortOrder: v.sortOrder ?? idx,
          colorHex: v.colorHex ?? null,
        };
        if (v.id) {
          const updatedVal = await tx.attributeValue.update({ where: { id: v.id }, data });
          await upsertAttributeValueFaTranslation(tx, updatedVal);
        } else {
          const createdVal = await tx.attributeValue.create({ data: { ...data, attributeId: id } });
          await upsertAttributeValueFaTranslation(tx, createdVal);
        }
      }
    }
  });

  const item = await prisma.attribute.findUnique({
    where: { id },
    include: { values: { orderBy: { sortOrder: "asc" } } },
  });
  return NextResponse.json({ item });
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("attributes.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  try {
    await prisma.attribute.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});
