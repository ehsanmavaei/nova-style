/**
 * Rewrites admin client components: bare `t()` / `getActiveLocale()` → `useShopI18n()`.
 * Skips files that already use useShopI18n.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "src", "components", "admin");

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else if (ent.name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

function transform(src, file) {
  if (!src.includes('"use client"') && !src.includes("'use client'")) return null;
  if (src.includes("useShopI18n")) return null;
  if (!/\bt\s*\(/.test(src) && !src.includes("getActiveLocale")) return null;

  let next = src;

  const importFromI18n = /import\s*\{([^}]+)\}\s*from\s*["']@\/lib\/i18n["'];?/;
  const m = next.match(importFromI18n);
  if (m) {
    const names = m[1]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const kept = names.filter((n) => n !== "t" && n !== "getActiveLocale");
    if (kept.length) {
      next = next.replace(importFromI18n, `import { ${kept.join(", ")} } from "@/lib/i18n";`);
    } else {
      next = next.replace(importFromI18n, "");
    }
  }

  if (!next.includes("useShopI18n")) {
    const hookImport = `import { useShopI18n } from "@/hooks/use-shop-i18n";\n`;
    const useClientEnd = next.search(/\n/);
    const insertAt = next.indexOf("\n", useClientEnd) + 1;
    next = next.slice(0, insertAt) + hookImport + next.slice(insertAt);
  }

  const needsLocale = next.includes("getActiveLocale");
  const needsMoney = /\bformatMoney\s*\(/.test(next) || next.includes("money(");
  const hookLine = needsLocale
    ? needsMoney
      ? "  const { t, locale, money } = useShopI18n();"
      : "  const { t, locale } = useShopI18n();"
    : "  const { t } = useShopI18n();";

  next = next.replace(/\bgetActiveLocale\(\)/g, "locale");

  const fnMatch = next.match(
    /export function (\w+)\([^)]*\)\s*\{/,
  );
  if (fnMatch) {
    const idx = fnMatch.index + fnMatch[0].length;
    const after = next.slice(idx, idx + 80);
    if (!after.includes("useShopI18n()")) {
      next = `${next.slice(0, idx)}\n${hookLine}\n${next.slice(idx)}`;
    }
  } else {
    const arrowMatch = next.match(/export (?:const|function) (\w+)\s*=\s*\([^)]*\)\s*=>\s*\{/);
    if (arrowMatch) {
      const idx = arrowMatch.index + arrowMatch[0].length;
      const after = next.slice(idx, idx + 80);
      if (!after.includes("useShopI18n()")) {
        next = `${next.slice(0, idx)}\n${hookLine}\n${next.slice(idx)}`;
      }
    } else {
      console.warn("skip (no export fn):", file);
      return null;
    }
  }

  next = next.replace(/\n{3,}/g, "\n\n");
  return next === src ? null : next;
}

let changed = 0;
for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, "utf8");
  const out = transform(src, file);
  if (out) {
    fs.writeFileSync(file, out);
    changed++;
    console.log("updated", path.relative(process.cwd(), file));
  }
}
console.log(`done: ${changed} files`);