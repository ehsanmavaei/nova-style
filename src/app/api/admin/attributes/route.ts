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
import { attributeEnPayloadSchema, attributeValueEnSchema } from "@/lib/admin/locale-payload";
import { syncAttributeEnTranslation, syncAttributeValueEnTranslation } from "@/server/content/sync-en";

const valueSchema = z.object({
  value: z.string().min(1).max(120),
  slug: z.string().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  en: attributeValueEnSchema,
});

const schema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
  values: z.array(valueSchema).optional(),
  en: attributeEnPayloadSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const items = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      translations: true,
      values: { orderBy: { sortOrder: "asc" }, include: { translations: true } },
    },
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("attributes.write");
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
      const created = await tx.attribute.create({
        data: {
          name: parsed.data.name.trim(),
          slug,
          sortOrder: parsed.data.sortOrder ?? 0,
          values: parsed.data.values
            ? {
                create: parsed.data.values.map((v, idx) => ({
                  value: v.value.trim(),
                  slug: v.slug?.trim() || slugifyPersian(v.value),
                  sortOrder: v.sortOrder ?? idx,
                  colorHex: v.colorHex ?? null,
                })),
              }
            : undefined,
        },
        include: { values: true },
      });
      await upsertAttributeFaTranslation(tx, created);
      if (parsed.data.en !== undefined) {
        await syncAttributeEnTranslation(tx, created.id, parsed.data.en);
      }
      for (const [idx, v] of created.values.entries()) {
        await upsertAttributeValueFaTranslation(tx, v);
        const enPayload = parsed.data.values?.[idx]?.en;
        if (enPayload !== undefined) {
          await syncAttributeValueEnTranslation(tx, v.id, enPayload);
        }
      }
      return created;
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});
