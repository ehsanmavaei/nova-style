import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { hasRedis } from "@/server/redis/get-redis";

export async function GET(): Promise<NextResponse> {
  const checks: Record<string, "ok" | "down" | "skipped"> = {
    database: "down",
    redis: "skipped",
  };
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "down";
  }

  if (hasRedis()) {
    try {
      const { getRedis } = await import("@/server/redis/get-redis");
      await getRedis().ping();
      checks.redis = "ok";
    } catch {
      checks.redis = "down";
    }
  }

  const healthy = checks.database === "ok" && checks.redis !== "down";
  return NextResponse.json({ ok: healthy, checks }, { status: healthy ? 200 : 503 });
}
