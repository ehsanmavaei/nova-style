import { prisma } from "@/server/db/prisma";
import type { SessionSubject } from "@prisma/client";
import { hashSessionToken } from "./token";

export async function createSession(params: {
  subjectType: SessionSubject;
  subjectId: string;
  token: string;
  days: number;
  userAgent?: string | null;
  ip?: string | null;
}): Promise<void> {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + params.days);
  await prisma.session.create({
    data: {
      subjectType: params.subjectType,
      subjectId: params.subjectId,
      tokenHash: hashSessionToken(params.token),
      expiresAt,
      userAgent: params.userAgent ?? null,
      ip: params.ip ?? null,
    },
  });
}

export async function deleteSessionByToken(token: string): Promise<void> {
  await prisma.session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  });
}

export async function findValidSession(token: string) {
  const row = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
  });
  if (!row || row.expiresAt < new Date()) {
    return null;
  }
  return row;
}
