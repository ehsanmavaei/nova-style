import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "src/app/api/admin");

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name === "route.ts") out.push(full);
  }
  return out;
}

const importLine = `import { adminRoute } from "@/lib/api/admin-route";\n`;

for (const file of walk(root)) {
  let content = fs.readFileSync(file, "utf8");
  if (content.includes("adminRoute")) continue;

  if (!content.includes('import { adminRoute }')) {
    const firstImport = content.indexOf("import ");
    if (firstImport === -1) continue;
    content = content.slice(0, firstImport) + importLine + content.slice(firstImport);
  }

  const replaced = content.replace(
    /export async function (GET|POST|PUT|PATCH|DELETE)\s*\(([^)]*)\)\s*:\s*Promise<[^>]+>\s*{/g,
    "export const $1 = adminRoute(async ($2) => {",
  );

  if (replaced === content) {
    console.warn("no change:", file);
    continue;
  }

  let depth = 0;
  const lines = replaced.split(/\r?\n/);
  const out = [];
  let inExport = false;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (line.includes("export const") && line.includes("adminRoute(async")) {
      inExport = true;
      depth = 0;
    }
    if (inExport) {
      for (const ch of line) {
        if (ch === "{") depth++;
        if (ch === "}") depth--;
      }
      if (depth === 0 && line.trim() === "}") {
        line = line.replace(/}\s*$/, "});");
        inExport = false;
      }
    }
    out.push(line);
  }

  fs.writeFileSync(file, out.join("\n"));
  console.log("wrapped", path.relative(process.cwd(), file));
}