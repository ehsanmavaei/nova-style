import { NextResponse } from "next/server";

/** Admin API error body: stable code only (optional fields); clients map via adminErrorMessage. */
export function adminJsonError(
  code: string,
  status: number,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({ code, ...extra }, { status });
}