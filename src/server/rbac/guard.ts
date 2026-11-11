import type { StaffRole } from "@prisma/client";
import { defaultPermissionsForRole, type PermissionKey } from "./permissions";
import { prisma } from "@/server/db/prisma";

export async function staffHasPermission(
  _staffId: string,
  role: StaffRole,
  required: PermissionKey,
): Promise<boolean> {
  const rolePermCount = await prisma.rolePermission.count({ where: { role } });
  if (rolePermCount === 0) {
    return defaultPermissionsForRole(role).includes(required);
  }
  const row = await prisma.rolePermission.findFirst({
    where: { role, permissionKey: required },
  });
  return row != null;
}
