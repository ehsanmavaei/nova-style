import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const PERSIAN = /[\u0600-\u06FF]/;

const ALLOWLIST = new Set<string>([
  // DB-backed demo content references in tests only
]);

const SKIP_DIRS = new Set(["admin", "node_modules", ".next", ".next-dev"]);

function walk(dir: string, out: string[] = [], allowAdminDir = false): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!allowAdminDir && SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(full, out, allowAdminDir);
    } else if (/\.(tsx?|jsx?)$/.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

const SCAN_ROOTS = [
  "src/components/storefront",
  "src/components/shop",
  "src/components/ui",
  "src/app/[locale]",
  "src/middleware.ts",
  "src/lib/i18n/storefront-error-codes.ts",
  "src/app/api",
];

const ADMIN_SCAN_ROOTS = [
  "src/app/admin",
  "src/components/admin",
  "src/lib/admin",
  "src/lib/permissions",
  "src/lib/inventory/stock-log-reason-labels.ts",
  "src/lib/i18n/admin-error-codes.ts",
];

function isExcluded(file: string): boolean {
  const norm = file.replace(/\\/g, "/");
  if (norm.includes("/admin/")) return true;
  if (norm.includes("/api/admin/")) return true;
  if (ALLOWLIST.has(norm)) return true;
  return false;
}

function scanRoots(roots: string[], excludeAdminApi: boolean, allowAdminDir = false) {
  const files: string[] = [];
  for (const rootRel of roots) {
    const abs = path.join(process.cwd(), rootRel);
    if (!fs.existsSync(abs)) continue;
    if (fs.statSync(abs).isFile()) files.push(abs);
    else walk(abs, files, allowAdminDir);
  }
  const offenders: string[] = [];
  for (const file of files) {
    if (excludeAdminApi && isExcluded(file)) continue;
    const rel = path.relative(process.cwd(), file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (line.trimStart().startsWith("//") || line.includes("eslint-disable")) return;
      if (PERSIAN.test(line)) {
        offenders.push(`${rel}:${idx + 1}: ${line.trim().slice(0, 120)}`);
      }
    });
  }
  return offenders;
}

describe("storefront source has no inline Persian literals", () => {
  it("scans src for Arabic-script characters outside message files", () => {
    const offenders = scanRoots(SCAN_ROOTS, true);
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});

describe("admin source has no inline Persian literals", () => {
  it("scans admin UI and helpers", () => {
    const offenders = scanRoots(ADMIN_SCAN_ROOTS, false, true);
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});