import { NextResponse } from "next/server";
import { bootstrapAdminRequestI18n } from "@/lib/i18n/request-store";
import { getCurrentStaff } from "./get-staff";
import { staffHasPermission } from "../rbac/guard";
import type { PermissionKey } from "../rbac/permissions";

export async function requireStaff(permission?: PermissionKey) {
  await bootstrapAdminRequestI18n();
  const staff = await getCurrentStaff();
  if (!staff || !staff.isActive || staff.deletedAt) {
    return {
      ok: false as const,
      response: NextResponse.json({ code: "unauthorized" }, { status: 401 }),
    };
  }
  if (permission) {
    const allowed = await staffHasPermission(staff.id, staff.role, permission);
    if (!allowed) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { code: "permission_denied", permission },
          { status: 403 },
        ),
      };
    }
  }
  return { ok: true as const, staff };
}
