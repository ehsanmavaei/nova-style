import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "src/app/api/admin");

const MSG_TO_CODE = {
  "validation.invalidBody": "validation_invalid_body",
  "validation.invalidInput": "validation_invalid_input",
  "errors.generic": "generic",
  "errors.unauthorized": "unauthorized",
  "errors.notFound": "not_found",
  "auth.customer.rateLimit": "auth_rate_limit",
  "auth.staff.badCredentials": "staff_bad_credentials",
  "catalog.errors.notFound": "catalog_not_found",
  "catalog.errors.duplicateSlug": "catalog_duplicate_slug",
  "catalog.errors.invalidParent": "catalog_invalid_parent",
  "catalog.upload.tooLarge": "catalog_upload_too_large",
  "catalog.products.imageInvalidType": "catalog_image_invalid_type",
  "catalog.products.imageLimit": "catalog_image_limit",
  "catalog.import.missingCsv": "catalog_import_missing_csv",
  "catalog.import.failed": "catalog_import_failed",
  "catalog.import.zipFailed": "catalog_import_zip_failed",
  "inventory.reasonNotAllowed": "inventory_reason_not_allowed",
  "inventory.reserve.insufficient": "inventory_reserve_insufficient",
};

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name === "route.ts") out.push(full);
  }
  return out;
}

function slugFromMsg(msgKey) {
  if (MSG_TO_CODE[msgKey]) return MSG_TO_CODE[msgKey];
  return msgKey.replace(/\./g, "_");
}

function transform(content) {
  let next = content;
  // { error: t("key"), code: "x" } -> { code: "x" }
  next = next.replace(
    /NextResponse\.json\(\{\s*error:\s*t\([^)]+\),\s*code:\s*"([^"]+)"([^}]*)\}/g,
    "NextResponse.json({ code: \"$1\"$2}",
  );
  // { error: t("key", { ... }) } with optional vars
  next = next.replace(
    /NextResponse\.json\(\{\s*error:\s*t\("([^"]+)"(?:,\s*\{([^}]*)\})?\)\s*\}/g,
    (_, msgKey, vars) => {
      const code = slugFromMsg(msgKey);
      const extra = vars?.trim() ? `, ${vars.trim()}` : "";
      return `NextResponse.json({ code: "${code}"${extra} }`;
    },
  );
  // multiline { error: t( on next lines
  next = next.replace(
    /NextResponse\.json\(\{\s*error:\s*t\("([^"]+)"\)\s*,/g,
    (_, msgKey) => {
      const code = slugFromMsg(msgKey);
      return `NextResponse.json({ code: "${code}",`;
    },
  );
  // Remove unused t import if no t( left
  if (!/\bt\(/.test(next) && /import \{[^}]*\bt\b[^}]*\} from "@\/lib\/i18n"/.test(next)) {
    next = next.replace(/import \{([^}]*)\} from "@\/lib\/i18n";\n/, (_, imp) => {
      const parts = imp.split(",").map((p) => p.trim()).filter((p) => p && p !== "t");
      return parts.length ? `import { ${parts.join(", ")} } from "@/lib/i18n";\n` : "";
    });
  }
  return next;
}

const routes = walk(ROOT);
let changed = 0;
for (const file of routes) {
  const before = fs.readFileSync(file, "utf8");
  const after = transform(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed++;
  }
}
console.log(`Updated ${changed} admin route files`);