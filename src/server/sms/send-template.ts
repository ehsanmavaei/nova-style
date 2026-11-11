import { prisma } from "@/server/db/prisma";
import { getSmsProvider } from "./factory";

function renderBody(template: string, vars: Record<string, string>): string {
  let out = template;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{${key}}`).join(value);
  }
  return out;
}

export async function sendSmsTemplate(
  phone: string,
  event: string,
  vars: Record<string, string>,
): Promise<void> {
  const row = await prisma.smsTemplate.findUnique({ where: { event } });
  if (!row?.isActive) return;
  const body = renderBody(row.body, vars);
  const sms = getSmsProvider();
  await sms.sendText(phone, body);
}
