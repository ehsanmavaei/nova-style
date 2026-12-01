import "dotenv/config";
import { execSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { prisma } from "../src/server/db/prisma";
import { syncSmsTemplates } from "../src/server/sms/sync-sms-templates";
import { runFaTranslationBackfillFromLegacy } from "../src/server/content/backfill-fa-from-legacy";

type Step = { name: string; ms: number; ok: boolean; detail?: string };

async function timeStep(name: string, fn: () => void | Promise<void>): Promise<Step> {
  const start = performance.now();
  try {
    await fn();
    return { name, ms: Math.round(performance.now() - start), ok: true };
  } catch (e) {
    return {
      name,
      ms: Math.round(performance.now() - start),
      ok: false,
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}

async function main() {
  const steps: Step[] = [];

  steps.push(
    await timeStep("legacy_snapshot", async () => {
      const legacy = "سفارش {number} ثبت.";
      const row = await prisma.smsTemplate.findUnique({ where: { event: "ORDER_PLACED" } });
      if (row) {
        await prisma.smsTemplate.update({ where: { id: row.id }, data: { body: legacy } });
        await prisma.smsTemplateTranslation.deleteMany({ where: { templateId: row.id } });
      }
    }),
  );

  steps.push(
    await timeStep("migrate_deploy", () => {
      execSync("npx prisma migrate deploy", { stdio: "pipe", encoding: "utf8" });
    }),
  );

  steps.push(
    await timeStep("sync_sms_templates", async () => {
      await syncSmsTemplates(prisma);
    }),
  );

  steps.push(
    await timeStep("backfill_fa_legacy", async () => {
      await runFaTranslationBackfillFromLegacy();
    }),
  );

  steps.push(
    await timeStep("check_translations", () => {
      execSync("npm run check:translations", { stdio: "pipe", encoding: "utf8" });
    }),
  );

  const preserved = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "ORDER_PLACED" } });
  steps.push({
    name: "legacy_body_preserved",
    ms: 0,
    ok: preserved.body === "سفارش {number} ثبت.",
    detail: preserved.body,
  });

  console.log(JSON.stringify({ steps, at: new Date().toISOString() }, null, 2));
  const failed = steps.filter((s) => !s.ok);
  if (failed.length) process.exit(1);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect().finally(() => process.exit(1));
  });