export type ContentLocaleTab = "fa" | "en";

export type EnCompletenessStatus = "complete" | "partial" | "missing";

export function trimLocalizedValue(v: string | null | undefined): string | null {
  if (v == null) return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function hasAnyLocalizedValue(
  fields: Record<string, string | null | undefined>,
  keys: readonly string[],
): boolean {
  return keys.some((k) => trimLocalizedValue(fields[k]) != null);
}

export function enCompleteness(
  fields: Record<string, string | null | undefined>,
  keys: readonly string[],
): { status: EnCompletenessStatus; filled: number; total: number } {
  const total = keys.length;
  const filled = keys.filter((k) => trimLocalizedValue(fields[k]) != null).length;
  if (filled === 0) return { status: "missing", filled, total };
  if (filled === total) return { status: "complete", filled, total };
  return { status: "partial", filled, total };
}

export function pickLocalizedRecord(
  source: Record<string, string | null | undefined>,
  keys: readonly string[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = source[k] ?? "";
  }
  return out;
}