/** Omit `en` from admin writes when all EN fields are blank (preserves existing EN rows). */
export function enPayloadIfAny(
  en: Record<string, string | undefined> | undefined,
): Record<string, string> | undefined {
  if (!en) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(en)) {
    out[k] = (v ?? "").trim();
  }
  if (!Object.values(out).some((v) => v !== "")) return undefined;
  return out;
}