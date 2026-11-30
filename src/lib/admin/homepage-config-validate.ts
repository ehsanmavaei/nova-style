import { HomepageSectionType } from "@prisma/client";

export const ADMIN_HOMEPAGE_CONFIG_INVALID = "admin_homepage_config_invalid" as const;

const MARKETING_TYPES = new Set<HomepageSectionType>([
  HomepageSectionType.TRUST,
  HomepageSectionType.SOCIAL,
]);

const MAX_KEYS = 50;
const MAX_VALUE_LEN = 10_000;

export type HomepageConfigParse =
  | { ok: true; value: Record<string, string> }
  | { ok: false; code: typeof ADMIN_HOMEPAGE_CONFIG_INVALID };

function asStringRecord(raw: unknown): Record<string, string> | null {
  if (raw == null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val !== "string") return null;
    if (val.length > MAX_VALUE_LEN) return null;
    out[key] = val;
  }
  if (Object.keys(out).length > MAX_KEYS) return null;
  return out;
}

/** Validate homepage section copy JSON (FA base config or EN overlay). */
export function parseHomepageSectionConfig(
  type: HomepageSectionType,
  raw: unknown,
): HomepageConfigParse {
  const record = asStringRecord(raw);
  if (record === null) {
    return { ok: false, code: ADMIN_HOMEPAGE_CONFIG_INVALID };
  }
  if (MARKETING_TYPES.has(type)) {
    return { ok: true, value: record };
  }
  if (Object.keys(record).length > 0) {
    return { ok: false, code: ADMIN_HOMEPAGE_CONFIG_INVALID };
  }
  return { ok: true, value: record };
}