import { NextResponse } from "next/server";
import { getCurrentStaff } from "./get-staff";
import { staffHasPermission } from "../rbac/guard";
import type { PermissionKey } from "../rbac/permissions";

export async function requireStaff(permission?: PermissionKey) {
  const staff = await getCurrentStaff();
  if (!staff || !staff.isActive || staff.deletedAt) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (permission) {
    const allowed = await staffHasPermission(staff.id, staff.role, permission);
    if (!allowed) {
      return { ok: false as const, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }
  }
  return { ok: true as const, staff };
}
