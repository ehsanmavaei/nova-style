/**
 * Read-only database audit: row counts per table + masked samples.
 * Uses only SELECT / COUNT queries via Prisma $queryRaw.
 */
import "dotenv/config";

import { PrismaClient, StaffRole } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";

const SAMPLE_LIMIT = 3;

const SENSITIVE_COLUMN =
  /(password|passwd|hash|token|secret|ciphertext|authority|refid|idempotency|providermessageid|guesttoken)/i;

const PHONE_COLUMN = /(^phone$|phone$|supportphone|ownerphone)/i;
const EMAIL_COLUMN = /email/i;

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url?.trim()) {
    throw new Error("DATABASE_URL is not set");
  }
  return url.trim();
}

function describeConnection(url: string): {
  host: string;
  port: string;
  database: string;
  user: string;
  schema: string;
  sslMode: string | null;
} {
  const normalized = url.replace(/^postgres(ql)?:\/\//, "http://");
  const parsed = new URL(normalized);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, "").split("?")[0] ?? "");
  const params = new URLSearchParams(parsed.search);
  return {
    host: parsed.hostname || "(unknown)",
    port: parsed.port || "5432",
    database: database || "(unknown)",
    user: decodeURIComponent(parsed.username || "(unknown)"),
    schema: params.get("schema") ?? "public",
    sslMode: params.get("sslmode"),
  };
}

function loadPrismaModelTables(): string[] {
  const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
  const text = readFileSync(schemaPath, "utf8");
  const models = [...text.matchAll(/^model\s+(\w+)\s+\{/gm)].map((m) => m[1]!);
  return models.sort((a, b) => a.localeCompare(b));
}

function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 6) return "***";
  return `${digits.slice(0, 4)}***${digits.slice(-2)}`;
}

function maskEmail(value: string): string {
  const at = value.indexOf("@");
  if (at <= 0) return "***@***";
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

function maskValue(key: string, value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "object") {
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map((v, i) => maskValue(`${key}[${i}]`, v));
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = maskValue(k, v);
    }
    return out;
  }
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
    return String(value);
  }
  const str = String(value);
  if (SENSITIVE_COLUMN.test(key)) {
    if (typeof value === "string" && value.length > 0) {
      return `[REDACTED:${value.length}chars]`;
    }
    return "[REDACTED]";
  }
  if (PHONE_COLUMN.test(key) && typeof value === "string") {
    return maskPhone(value);
  }
  if (EMAIL_COLUMN.test(key) && typeof value === "string") {
    return maskEmail(value);
  }
  return value;
}

function maskRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = maskValue(k, v);
  }
  return out;
}

function quoteIdent(ident: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(ident)) {
    throw new Error(`Unsafe table identifier: ${ident}`);
  }
  return `"${ident}"`;
}

async function main(): Promise<void> {
  const databaseUrl = requireDatabaseUrl();
  const conn = describeConnection(databaseUrl);

  console.log("=== Database audit (read-only) ===");
  console.log(`Host:     ${conn.host}:${conn.port}`);
  console.log(`Database: ${conn.database}`);
  console.log(`User:     ${conn.user}`);
  console.log(`Schema:   ${conn.schema}`);
  if (conn.sslMode) console.log(`SSL:      ${conn.sslMode}`);
  console.log("");

  const prisma = new PrismaClient();
  try {
    const modelTables = loadPrismaModelTables();
    const tablesInDb = await prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = ${conn.schema}
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;
    const dbTableSet = new Set(tablesInDb.map((t) => t.table_name));

    const missingInDb = modelTables.filter((t) => !dbTableSet.has(t));
    const extraInDb = [...dbTableSet].filter((t) => !modelTables.includes(t));
    if (missingInDb.length) {
      console.log("Note: Prisma models with no physical table:", missingInDb.join(", "));
    }
    if (extraInDb.length) {
      console.log("Note: DB tables not in schema.prisma:", extraInDb.join(", "));
    }
    console.log("");

    const auditTables = modelTables.length ? modelTables : [...dbTableSet].sort();
    let totalRows = 0;
    const summary: { table: string; count: number }[] = [];

    for (const table of auditTables) {
      if (!dbTableSet.has(table)) {
        summary.push({ table, count: -1 });
        continue;
      }
      const q = quoteIdent(table);
      const countRows = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT COUNT(*)::bigint AS count FROM ${q}`,
      );
      const count = Number(countRows[0]?.count ?? 0);
      totalRows += count;
      summary.push({ table, count });
    }

    console.log("--- Row counts (prisma/schema.prisma models) ---");
    const colW = Math.max(8, ...summary.map((s) => s.table.length));
    for (const { table, count } of summary) {
      const countStr = count < 0 ? "MISSING" : String(count);
      console.log(`${table.padEnd(colW)}  ${countStr}`);
    }
    console.log("");
    console.log(`Total rows (summed): ${totalRows}`);
    console.log("");

    for (const { table, count } of summary) {
      if (count <= 0) continue;
      const q = quoteIdent(table);
      const samples = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
        `SELECT * FROM ${q} ORDER BY 1 LIMIT ${SAMPLE_LIMIT}`,
      );
      console.log(`--- Samples: ${table} (${count} rows) ---`);
      for (let i = 0; i < samples.length; i++) {
        console.log(`[${i + 1}]`, JSON.stringify(maskRow(samples[i]!), null, 2));
      }
      console.log("");
    }

    console.log("--- Staff / admin hints (read-only) ---");
    const staffByRole = await prisma.staffUser.groupBy({
      by: ["role"],
      _count: { _all: true },
      where: { deletedAt: null },
    });
    for (const row of staffByRole) {
      console.log(`StaffUser.${row.role}: ${row._count._all}`);
    }

    const owners = await prisma.staffUser.findMany({
      where: { role: StaffRole.OWNER, deletedAt: null },
      select: { id: true, phone: true, name: true, isActive: true, passwordHash: true },
      take: 10,
    });
    const adminPhone = process.env.ADMIN_PHONE?.trim();
    for (const o of owners) {
      const phoneMasked = maskPhone(o.phone);
      const matchesEnv =
        adminPhone != null && adminPhone.length > 0 ? (o.phone === adminPhone ? "yes" : "no") : "n/a (ADMIN_PHONE unset)";
      console.log(
        `OWNER: name=${o.name} phone=${phoneMasked} active=${o.isActive} passwordHashSet=${o.passwordHash.length > 0} matches_ADMIN_PHONE=${matchesEnv}`,
      );
    }
    if (!owners.length) {
      console.log("OWNER: none found");
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    console.log(`StoreSettings id=1: ${settings ? "present" : "MISSING"}`);
    if (settings) {
      console.log(
        `  storeName=${settings.storeName} paymentTestMode=${settings.paymentTestMode} supportPhone=${settings.supportPhone ? maskPhone(settings.supportPhone) : "(null)"}`,
      );
    }

    const permCount = await prisma.permission.count();
    const rolePermCount = await prisma.rolePermission.count();
    const homepageCount = await prisma.homepageSection.count();
    console.log(`Permission rows: ${permCount} (expected ${29} keys if fully seeded)`);
    console.log(`RolePermission rows: ${rolePermCount}`);
    console.log(`HomepageSection rows: ${homepageCount}`);

    console.log("");
    console.log("=== Audit complete (no writes performed) ===");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});