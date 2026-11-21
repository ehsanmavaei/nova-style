import { NextResponse } from "next/server";
import { bootstrapRequestI18n } from "@/lib/i18n/request-store";
import { getCurrentStaff } from "./get-staff";
import { staffHasPermission } from "../rbac/guard";
import type { PermissionKey } from "../rbac/permissions";
import { permissionDeniedMessage } from "@/lib/permissions/permission-labels";

export async function requireStaff(permission?: PermissionKey) {
  await bootstrapRequestI18n();
  const staff = await getCurrentStaff();
  if (!staff || !staff.isActive || staff.deletedAt) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (permission) {
    const allowed = await staffHasPermission(staff.id, staff.role, permission);
    if (!allowed) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: "Forbidden", message: permissionDeniedMessage(permission) },
          { status: 403 },
        ),
      };
    }
  }
  return { ok: true as const, staff };
}
