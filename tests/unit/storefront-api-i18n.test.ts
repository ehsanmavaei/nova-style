import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const API_ROOT = path.join(process.cwd(), "src/app/api");

/** Webhooks and infra — no customer locale bootstrap required. */
const EXEMPT = new Set([
  "src/app/api/health/route.ts",
  "src/app/api/media/[...path]/route.ts",
  "src/app/api/payments/zarinpal/callback/route.ts",
]);

function walkRoutes(dir: string, out: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkRoutes(full, out);
    else if (ent.name === "route.ts") out.push(full);
  }
  return out;
}

function isStorefrontApi(rel: string): boolean {
  if (rel.includes("/api/admin/")) return false;
  if (EXEMPT.has(rel)) return false;
  return rel.startsWith("src/app/api/");
}

describe("storefront API routes use storefrontRoute wrapper", () => {
  it("fails when a storefront route defines handlers without storefrontRoute", () => {
    const routes = walkRoutes(API_ROOT);
    const offenders: string[] = [];

    for (const abs of routes) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, "/");
      if (!isStorefrontApi(rel)) continue;

      const content = fs.readFileSync(abs, "utf8");
      const usesLegacyExport = /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/.test(content);
      const usesWrapper = content.includes("storefrontRoute");

      if (usesLegacyExport || !usesWrapper) {
        offenders.push(rel);
      }
    }

    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});