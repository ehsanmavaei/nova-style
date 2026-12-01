import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.join(process.cwd(), "src");
const ALLOW = new Set([
  path.normalize("src/server/sms/send-template.ts"),
  path.normalize("src/server/sms/send-otp.ts"),
  path.normalize("src/server/sms/dev-log.ts"),
]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === "node_modules") continue;
      walk(p, out);
    } else if (p.endsWith(".ts") || p.endsWith(".tsx")) {
      out.push(p);
    }
  }
  return out;
}

describe("sms hardcoded body guard", () => {
  it("does not call provider sendText/sendOtp outside sms sender modules", () => {
    const hits: string[] = [];
    for (const file of walk(ROOT)) {
      const rel = path.normalize(path.relative(process.cwd(), file));
      if (ALLOW.has(rel)) continue;
      const text = readFileSync(file, "utf8");
      if (/\bsendText\s*\(\s*[^,]+,\s*[`'"]/.test(text)) {
        hits.push(`${rel}: sendText with literal body`);
      }
      if (rel.endsWith("types.ts")) continue;
      if (/\bsendOtp\s*\(/.test(text)) {
        hits.push(`${rel}: sendOtp`);
      }
    }
    expect(hits).toEqual([]);
  });
});