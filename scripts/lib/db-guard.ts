import { createInterface } from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import { parseDatabaseUrl, formatDatabaseTarget } from "./parse-database-url";

export type RequireNonProductionOptions = {
  /** Prompt to type the database name before continuing (destructive scripts). */
  confirm?: boolean;
  /** Skip interactive confirm (e.g. --dry-run). */
  skipConfirm?: boolean;
};

function parseAllowlist(envKey: string): Set<string> {
  const raw = process.env[envKey]?.trim();
  if (!raw) return new Set();
  return new Set(
    raw
      .split(/[,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

function isProductionBlocked(info: ReturnType<typeof parseDatabaseUrl>): string | null {
  if (process.env.ALLOW_DESTRUCTIVE_DB === "1") {
    return null;
  }

  if (process.env.NODE_ENV === "production") {
    return "NODE_ENV is production (set ALLOW_DESTRUCTIVE_DB=1 to override).";
  }

  const hosts = parseAllowlist("PROD_DB_HOSTS");
  const names = parseAllowlist("PROD_DB_NAMES");
  const host = info.host.toLowerCase();
  const db = info.database.toLowerCase();

  if (hosts.has(host)) {
    return `Database host "${info.host}" is listed in PROD_DB_HOSTS.`;
  }
  if (names.has(db)) {
    return `Database name "${info.database}" is listed in PROD_DB_NAMES.`;
  }

  return null;
}

async function promptConfirmation(expected: string): Promise<void> {
  const rl = createInterface({ input, output });
  const answer = await new Promise<string>((resolve) => {
    rl.question(`Type the database name "${expected}" to continue: `, resolve);
  });
  rl.close();
  if (answer.trim() !== expected) {
    throw new Error("Confirmation failed — aborting.");
  }
}

/**
 * Production bootstrap must name its target. Missing lists, or a database that
 * is not on both lists, abort the seed. Development seeds are unchanged.
 */
export function requireDeclaredProductionDatabase(): void {
  if (process.env.NODE_ENV !== "production") return;

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const hosts = parseAllowlist("PROD_DB_HOSTS");
  const names = parseAllowlist("PROD_DB_NAMES");
  if (hosts.size === 0 || names.size === 0) {
    throw new Error(
      "PROD_DB_HOSTS and PROD_DB_NAMES must both be set when NODE_ENV is production.",
    );
  }

  const info = parseDatabaseUrl(url);
  const hostOk = hosts.has(info.host.toLowerCase());
  const nameOk = names.has(info.database.toLowerCase());
  if (!hostOk || !nameOk) {
    throw new Error(
      `Refusing to seed ${formatDatabaseTarget(info)}: the host must be listed in PROD_DB_HOSTS and the database name in PROD_DB_NAMES.`,
    );
  }
}

/**
 * Refuse production / allowlisted databases unless ALLOW_DESTRUCTIVE_DB=1.
 * Prints target; optionally requires typing the database name.
 */
export async function requireNonProduction(options: RequireNonProductionOptions = {}): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const info = parseDatabaseUrl(url);
  console.log(`Database target: ${formatDatabaseTarget(info)}`);

  const blockReason = isProductionBlocked(info);
  if (blockReason) {
    throw new Error(`Blocked: ${blockReason}`);
  }

  if (options.confirm && !options.skipConfirm && process.env.ALLOW_DESTRUCTIVE_DB !== "1") {
    await promptConfirmation(info.database);
  }
}