import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const API_ROOT = path.join(process.cwd(), "src/app/api/admin");

function walkRoutes(dir: string, out: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkRoutes(full, out);
    else if (ent.name === "route.ts") out.push(full);
  }
  return out;
}

describe("admin API routes return stable error codes", () => {
  it("does not embed localized error strings in JSON responses", () => {
    const routes = walkRoutes(API_ROOT);
    const offenders: string[] = [];
    for (const abs of routes) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, "/");
      const content = fs.readFileSync(abs, "utf8");
      if (/error:\s*t\(/.test(content) || /message:\s*t\(/.test(content)) {
        offenders.push(rel);
      }
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});

describe("admin API routes use adminRoute wrapper", () => {
  it("fails when a route defines handlers without adminRoute", () => {
    const routes = walkRoutes(API_ROOT);
    const offenders: string[] = [];
    for (const abs of routes) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, "/");
      const content = fs.readFileSync(abs, "utf8");
      const usesLegacyExport = /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/.test(content);
      const usesWrapper = content.includes("adminRoute");
      if (usesLegacyExport || !usesWrapper) {
        offenders.push(rel);
      }
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});