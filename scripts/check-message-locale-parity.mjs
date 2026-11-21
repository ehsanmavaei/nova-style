import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fa = JSON.parse(readFileSync(join(root, "messages/fa.json"), "utf8"));
const en = JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8"));

function leafKeys(obj, prefix = "") {
  const out = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out.push(path);
    } else if (value && typeof value === "object") {
      out.push(...leafKeys(value, path));
    }
  }
  return out;
}

function placeholders(s) {
  const matches = s.match(/\{(\w+)\}/g) ?? [];
  return matches.sort().join(",");
}

const faKeys = leafKeys(fa);
const enKeys = leafKeys(en);
const faSet = new Set(faKeys);
const enSet = new Set(enKeys);

const missingInEn = faKeys.filter((k) => !enSet.has(k));
const extraInEn = enKeys.filter((k) => !faSet.has(k));

let mismatch = 0;
for (const key of faKeys.filter((k) => enSet.has(k))) {
  const faVal = key.split(".").reduce((cur, p) => cur?.[p], fa);
  const enVal = key.split(".").reduce((cur, p) => cur?.[p], en);
  if (placeholders(faVal) !== placeholders(enVal)) {
    mismatch += 1;
    console.error(`Placeholder mismatch at ${key}`);
  }
}

if (missingInEn.length > 0) {
  console.error("Missing in en.json:", missingInEn.slice(0, 20));
}
if (extraInEn.length > 0) {
  console.error("Extra in en.json:", extraInEn.slice(0, 20));
}

if (missingInEn.length || extraInEn.length || mismatch) {
  console.error(
    `Message parity failed (fa: ${faKeys.length}, en: ${enKeys.length}, placeholder mismatches: ${mismatch})`,
  );
  process.exit(1);
}

console.log(`Message parity OK (${faKeys.length} keys)`);