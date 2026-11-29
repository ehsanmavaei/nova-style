import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { loadCsvValidationContext } from "@/server/catalog/csv/context";
import { importValidatedCatalog } from "@/server/catalog/csv/import";
import { parseCsvContent } from "@/server/catalog/csv/parse";
import { validateCsvImport } from "@/server/catalog/csv/validate";
import { loadProductImportZip } from "@/server/catalog/csv/zip-archive";
export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("products.import");
  if (!guard.ok) {
    return guard.response;
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }

  const csvFile = form.get("csv");
  if (!(csvFile instanceof File)) {
    return NextResponse.json({ code: "catalog_import_missing_csv" }, { status: 400 });
  }
  const csvText = await csvFile.text();
  const parsed = parseCsvContent(csvText);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        code: "catalog_import_failed",
        errors: [{ line: parsed.line, code: parsed.message }],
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
          code: "catalog_import_zip_failed",
          errors: [{ line: 0, code: loaded.code }],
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
        code: "catalog_import_failed",
        errors: validated.errors.map((e) => ({
          line: e.line,
          code: e.code,
          detail: e.detail,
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
