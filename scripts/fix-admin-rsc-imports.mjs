import fs from "node:fs";
import path from "node:path";

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name === "page.tsx") out.push(full);
  }
  return out;
}

for (const file of walk(path.join(process.cwd(), "src/app/admin"))) {
  let content = fs.readFileSync(file, "utf8");
  if (!content.includes("getAdminRscI18n()")) continue;
  if (content.includes('import { getAdminRscI18n }')) continue;
  const imp = 'import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";\n';
  const m = content.match(/^(import[^\n]+\n)+/);
  if (m) content = content.replace(m[0], m[0] + imp);
  else content = imp + content;
  fs.writeFileSync(file, content);
  console.log(file);
}