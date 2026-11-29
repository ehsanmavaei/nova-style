import { describe, expect, it } from "vitest";
import { buildProductsCsv } from "@/server/catalog/csv/export";

describe("CSV EN columns", () => {
  it("exports optional EN headers after FA columns", async () => {
    const csv = await buildProductsCsv();
    const header = csv.split("\n")[0] ?? "";
    expect(header).toContain("name_en");
    expect(header).toContain("product_name");
    expect(header.indexOf("product_name")).toBeLessThan(header.indexOf("name_en"));
  });
});