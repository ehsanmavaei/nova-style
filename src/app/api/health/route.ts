import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { hasRedis } from "@/server/redis/get-redis";

/** No auth. `?live=1` = process up only (for container healthcheck bind probe). */
export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  if (url.searchParams.get("live") === "1") {
    return NextResponse.json({ ok: true, live: true }, { status: 200 });
  }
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
