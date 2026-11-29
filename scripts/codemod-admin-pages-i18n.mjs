import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "src/app/admin");

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name === "page.tsx") out.push(full);
  }
  return out;
}

function transform(content, file) {
  if (content.includes("getAdminRscI18n()")) return content;
  if (!/\bt\(/.test(content) && !/from "@\/lib\/i18n\/display"/.test(content)) {
    return content;
  }
  let next = content;
  if (!next.includes("getAdminRscI18n")) {
    next = next.replace(
      /^(import .+\n)+/,
      (head) => `${head}import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";\n`,
    );
  }
  next = next.replace(
    /export default async function (\w+)\(([^)]*)\)\s*\{/,
    (m, name, args) =>
      `export default async function ${name}(${args}) {\n  const { st, locale, money, qty, date } = await getAdminRscI18n();`,
  );
  next = next.replace(/\bt\(/g, "st(");
  next = next.replace(/from "@\/lib\/i18n";\n/g, "");
  next = next.replace(/import \{[^}]*\} from "@\/lib\/i18n\/display";\n/g, "");
  next = next.replace(/FaDate/g, "LocaleDate");
  next = next.replace(
    /@\/components\/ui\/fa-date/g,
    "@/components/ui/locale-date",
  );
  if (next.includes("LocaleDate") && !next.includes("locale-date")) {
    next = next.replace(
      /import \{ getAdminRscI18n \}/,
      'import { LocaleDate } from "@/components/ui/locale-date";\nimport { getAdminRscI18n }',
    );
  }
  return next;
}

const pages = walk(ROOT);
let changed = 0;
for (const file of pages) {
  const before = fs.readFileSync(file, "utf8");
  const after = transform(before, file);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed++;
    console.log(path.relative(process.cwd(), file));
  }
}
console.log(`Updated ${changed} admin pages`);