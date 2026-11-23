import { adminRoute } from "@/lib/api/admin-route";
import { StaffRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { patchStaffUser, softDeleteStaffUser } from "@/server/staff/manage";
import { t } from "@/lib/i18n";

const patchSchema = z.object({
  role: z.nativeEnum(StaffRole).optional(),
  isActive: z.boolean().optional(),
  name: z.string().min(1).max(120).optional(),
});

type Params = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("staff.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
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
    const item = await patchStaffUser(id, parsed.data);
    if (!item) {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (e) {
    if (e instanceof Error && e.message === "last_owner") {
      return NextResponse.json({ error: "last_owner" }, { status: 409 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("staff.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  try {
    const ok = await softDeleteStaffUser(id);
    if (!ok) {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Error && e.message === "last_owner") {
      return NextResponse.json({ error: "last_owner" }, { status: 409 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
