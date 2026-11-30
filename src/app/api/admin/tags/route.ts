import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { upsertTagFaTranslation } from "@/server/content/sync-fa";
import { tagEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncTagEnTranslation } from "@/server/content/sync-en";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  en: tagEnPayloadSchema,
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) return guard.response;
  const items = await prisma.tag.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("attributes.write");
  if (!guard.ok) return guard.response;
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
      const created = await tx.tag.create({
        data: { name: parsed.data.name.trim(), slug },
      });
      await upsertTagFaTranslation(tx, created);
      if (parsed.data.en !== undefined) {
        await syncTagEnTranslation(tx, created.id, parsed.data.en);
      }
      return created;
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});