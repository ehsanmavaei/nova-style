import { spawnSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const base = process.env.LIGHTHOUSE_BASE_URL ?? "http://127.0.0.1:3000";
const paths = [
  { label: "home", path: "/" },
  { label: "listing", path: "/c/tshirt" },
  { label: "product", path: "/p/shomiz-sonia" },
];

function runLighthouse(url) {
  const dir = mkdtempSync(path.join(tmpdir(), "lh-"));
  const out = path.join(dir, "report.json");
  const args = [
    url,
    "--only-categories=performance,accessibility,best-practices,seo",
    "--form-factor=mobile",
    "--screenEmulation.mobile",
    "--screenEmulation.width=375",
    "--screenEmulation.height=812",
    "--chrome-flags=--headless=new",
    `--output=json`,
    `--output-path=${out}`,
    "--quiet",
  ];
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const res = spawnSync(npx, ["--yes", "lighthouse", ...args], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) {
    rmSync(dir, { recursive: true, force: true });
    throw new Error(`lighthouse failed for ${url}`);
  }
  const report = JSON.parse(readFileSync(out, "utf8"));
  rmSync(dir, { recursive: true, force: true });
  return report;
}

for (const { label, path: p } of paths) {
  const url = `${base.replace(/\/$/, "")}${p}`;
  const report = runLighthouse(url);
  const c = report.categories;
  const perf = Math.round((c.performance?.score ?? 0) * 100);
  const a11y = Math.round((c.accessibility?.score ?? 0) * 100);
  const bp = Math.round((c["best-practices"]?.score ?? 0) * 100);
  const seo = Math.round((c.seo?.score ?? 0) * 100);
  console.log(`${label}\tperf=${perf}\ta11y=${a11y}\tbp=${bp}\tseo=${seo}`);
  if (perf < 90 && label === "home") {
    const audits = report.audits;
    for (const id of [
      "largest-contentful-paint",
      "total-blocking-time",
      "server-response-time",
      "render-blocking-resources",
      "unused-javascript",
      "modern-image-formats",
    ]) {
      const a = audits[id];
      if (a) console.log(`  ${id}: ${a.displayValue ?? a.title} (score ${a.score})`);
    }
  }
}
