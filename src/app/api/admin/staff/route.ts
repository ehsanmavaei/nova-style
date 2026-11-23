import { adminRoute } from "@/lib/api/admin-route";
import { StaffRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { ensurePermissionKeysSeeded } from "@/server/rbac/ensure-permissions";
import { PERMISSION_KEYS } from "@/server/rbac/permissions";
import { createStaffUser, listRolePermissions, setRolePermissions } from "@/server/staff/manage";
import { t } from "@/lib/i18n";

const createSchema = z.object({
  phone: z.string().min(10).max(15),
  name: z.string().min(1).max(120),
  password: z.string().min(8).max(128),
  role: z.nativeEnum(StaffRole),
});

const rolePermSchema = z.object({
  role: z.nativeEnum(StaffRole),
  permissionKeys: z.array(z.string()),
});

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("staff.manage");
  if (!guard.ok) return guard.response;
  await ensurePermissionKeysSeeded();
  const url = new URL(req.url);
  const roleParam = url.searchParams.get("role");
  const staff = await prisma.staffUser.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, phone: true, name: true, role: true, isActive: true, createdAt: true },
  });
  const roles = Object.values(StaffRole);
  const rolePermissions: Record<string, string[]> = {};
  for (const role of roles) {
    if (roleParam && role !== roleParam) continue;
    rolePermissions[role] = await listRolePermissions(role);
  }
  return NextResponse.json({ staff, roles, permissionKeys: PERMISSION_KEYS, rolePermissions });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("staff.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  if (body && typeof body === "object" && "permissionKeys" in (body as object)) {
    const parsed = rolePermSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
    }
    await setRolePermissions(
      parsed.data.role,
      parsed.data.permissionKeys as (typeof PERMISSION_KEYS)[number][],
    );
    return NextResponse.json({ ok: true });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const item = await createStaffUser(parsed.data);
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 409 });
  }
});
