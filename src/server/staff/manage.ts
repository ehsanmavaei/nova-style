import argon2 from "argon2";
import { StaffRole } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { defaultPermissionsForRole, PERMISSION_KEYS, type PermissionKey } from "@/server/rbac/permissions";

export async function countActiveOwners(excludeId?: string): Promise<number> {
  return prisma.staffUser.count({
    where: {
      role: StaffRole.OWNER,
      isActive: true,
      deletedAt: null,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

export async function createStaffUser(input: {
  phone: string;
  name: string;
  password: string;
  role: StaffRole;
}) {
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  return prisma.staffUser.create({
    data: {
      phone: input.phone.trim(),
      name: input.name.trim(),
      passwordHash,
      role: input.role,
    },
    select: { id: true, phone: true, name: true, role: true, isActive: true, createdAt: true },
  });
}

export async function patchStaffUser(
  id: string,
  data: Partial<{ role: StaffRole; isActive: boolean; name: string }>,
) {
  const existing = await prisma.staffUser.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    return null;
  }
  if (existing.role === StaffRole.OWNER) {
    const demoting = data.role != null && data.role !== StaffRole.OWNER;
    const deactivating = data.isActive === false;
    if (demoting || deactivating) {
      const others = await countActiveOwners(id);
      if (others === 0) {
        throw new Error("last_owner");
      }
    }
  }
  return prisma.staffUser.update({
    where: { id },
    data: {
      role: data.role,
      isActive: data.isActive,
      name: data.name?.trim(),
    },
    select: { id: true, phone: true, name: true, role: true, isActive: true, createdAt: true },
  });
}

export async function softDeleteStaffUser(id: string) {
  const existing = await prisma.staffUser.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    return false;
  }
  if (existing.role === StaffRole.OWNER) {
    const others = await countActiveOwners(id);
    if (others === 0) {
      throw new Error("last_owner");
    }
  }
  await prisma.staffUser.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  return true;
}

export async function listRolePermissions(role: StaffRole): Promise<PermissionKey[]> {
  const rows = await prisma.rolePermission.findMany({ where: { role } });
  if (!rows.length) {
    return defaultPermissionsForRole(role);
  }
  return rows.map((r) => r.permissionKey as PermissionKey);
}

export async function setRolePermissions(role: StaffRole, keys: PermissionKey[]): Promise<void> {
  const valid = new Set(PERMISSION_KEYS);
  const filtered = [...new Set(keys.filter((k) => valid.has(k)))];
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { role } }),
    prisma.rolePermission.createMany({
      data: filtered.map((permissionKey) => ({ role, permissionKey })),
      skipDuplicates: true,
    }),
  ]);
}
