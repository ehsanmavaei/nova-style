import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { loadCsvValidationContext } from "@/server/catalog/csv/context";
import { importValidatedCatalog } from "@/server/catalog/csv/import";
import { parseCsvContent } from "@/server/catalog/csv/parse";
import { validateCsvImport } from "@/server/catalog/csv/validate";
import { loadProductImportZip } from "@/server/catalog/csv/zip-archive";
import { t } from "@/lib/i18n";

function errorMessage(code: string, detail?: string): string {
  const zipKey = `catalog.import.zipErrors.${code}`;
  if (code.startsWith("zip_")) {
    const zipMsg = t(zipKey);
    if (zipMsg !== zipKey) {
      return zipMsg;
    }
  }
  const csvKey = `catalog.csvErrors.${code}`;
  const msg = t(csvKey);
  if (msg === csvKey) {
    return detail ? `${code}: ${detail}` : code;
  }
  return detail ? msg.replace("{detail}", detail) : msg;
}

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("products.import");
  if (!guard.ok) {
    return guard.response;
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }

  const csvFile = form.get("csv");
  if (!(csvFile instanceof File)) {
    return NextResponse.json({ error: t("catalog.import.missingCsv") }, { status: 400 });
  }
  const csvText = await csvFile.text();
  const parsed = parseCsvContent(csvText);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        error: t("catalog.import.failed"),
        errors: [{ line: parsed.line, message: errorMessage(parsed.message) }],
      },
      { status: 400 },
    );
  }

  let zipFileNames: Set<string> | null = null;
  let zipBuffer: Buffer | null = null;
  const zipField = form.get("zip");
  if (zipField instanceof File && zipField.size > 0) {
    zipBuffer = Buffer.from(await zipField.arrayBuffer());
    const loaded = await loadProductImportZip(zipBuffer);
    if (!loaded.ok) {
      return NextResponse.json(
        {
          error: t("catalog.import.zipFailed"),
          errors: [{ line: 0, message: errorMessage(loaded.code) }],
        },
        { status: 400 },
      );
    }
    zipFileNames = loaded.fileNames;
  }

  const ctx = await loadCsvValidationContext(zipFileNames);
  const validated = validateCsvImport(parsed.headers, parsed.rows, ctx);
  if (!validated.ok) {
    return NextResponse.json(
      {
        error: t("catalog.import.failed"),
        errors: validated.errors.map((e) => ({
          line: e.line,
          message: errorMessage(e.code, e.detail),
        })),
      },
      { status: 400 },
    );
  }

  try {
    await importValidatedCatalog(validated.groups, zipBuffer);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "import_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    importedProducts: validated.groups.length,
    importedVariants: validated.groups.reduce((n, g) => n + g.variants.length, 0),
  });
});
