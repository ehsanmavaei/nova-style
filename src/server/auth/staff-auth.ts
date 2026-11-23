import argon2 from "argon2";
import { prisma } from "@/server/db/prisma";

export async function verifyStaffCredentials(
  phone: string,
  password: string,
): Promise<
  | {
      ok: true;
      staff: {
        id: string;
        role: import("@prisma/client").StaffRole;
        preferredLocale: import("@prisma/client").ShopLocale | null;
      };
    }
  | { ok: false }
> {
  const staff = await prisma.staffUser.findFirst({
    where: { phone, deletedAt: null, isActive: true },
  });
  if (!staff) {
    return { ok: false };
  }
  const match = await argon2.verify(staff.passwordHash, password);
  if (!match) {
    return { ok: false };
  }
  return {
    ok: true,
    staff: { id: staff.id, role: staff.role, preferredLocale: staff.preferredLocale },
  };
}
