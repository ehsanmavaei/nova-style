export type CsvRow = {
  line: number;
  cells: Record<string, string>;
};

export type CsvParseResult =
  | { ok: true; headers: string[]; rows: CsvRow[] }
  | { ok: false; line: number; message: string };

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseCsvContent(content: string): CsvParseResult {
  const normalized = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n").filter((l, idx, arr) => {
    if (idx === arr.length - 1 && l === "") {
      return false;
    }
    return true;
  });
  if (lines.length === 0) {
    return { ok: false, line: 1, message: "empty_file" };
  }
  const headers = parseCsvLine(lines[0] ?? "").map((h) => h.trim());
  if (headers.some((h) => !h)) {
    return { ok: false, line: 1, message: "invalid_header" };
  }
  const rows: CsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const parts = parseCsvLine(lines[i] ?? "");
    if (parts.length !== headers.length) {
      return { ok: false, line: lineNo, message: "column_count_mismatch" };
    }
    const cells: Record<string, string> = {};
    headers.forEach((h, idx) => {
      cells[h] = (parts[idx] ?? "").trim();
    });
    rows.push({ line: lineNo, cells });
  }
  return { ok: true, headers, rows };
}
