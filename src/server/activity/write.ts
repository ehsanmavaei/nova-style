import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

const REDACT = /password|otp|secret|hash|token/i;

function redactValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(redactValue);
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = REDACT.test(k) ? "[redacted]" : redactValue(v);
    }
    return out;
  }
  return value;
}

export async function logActivity(input: {
  staffId?: string;
  action: string;
  entityType: string;
  entityId: string;
  diff?: unknown;
  ip?: string | null;
}): Promise<void> {
  const diff =
    input.diff === undefined
      ? undefined
      : (redactValue(input.diff) as Prisma.InputJsonValue);
  await prisma.activityLog.create({
    data: {
      staffId: input.staffId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      diff,
      ip: input.ip ?? null,
    },
  });
}
