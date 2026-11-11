import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/jobs/schedule-webhook-delivery", () => ({
  scheduleWebhookDeliveryJob: vi.fn().mockResolvedValue(undefined),
}));
import { prisma } from "@/server/db/prisma";
import { encryptWebhookSecret } from "@/server/webhooks/encrypt-secret";
import { signWebhookPayload, verifyWebhookSignature } from "@/server/webhooks/sign";
import { queueWebhookEvent } from "@/server/webhooks/queue-event";
import { deliverWebhook } from "@/server/webhooks/deliver";
import { runJob } from "@/jobs/processors";

describe("webhooks delivery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("queues delivery, processor succeeds, HMAC verifies", async () => {
    process.env.WEBHOOK_ENCRYPTION_KEY = process.env.WEBHOOK_ENCRYPTION_KEY ?? "test-webhook-key";
    const plain = randomBytes(16).toString("hex");
    const ciphertext = encryptWebhookSecret(plain);
    const endpoint = await prisma.webhookEndpoint.create({
      data: {
        url: "https://example.com/hook",
        secretCiphertext: ciphertext,
        events: ["order.created"],
        isActive: true,
      },
    });

    let seenSignature = "";
    let seenBody = "";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        seenSignature = String(
          (init?.headers as Record<string, string>)?.["X-Webhook-Signature"] ?? "",
        );
        seenBody = String(init?.body ?? "");
        return new Response("ok", { status: 200 });
      },
    );

    await queueWebhookEvent("order.created", { orderId: "x", number: "1" });
    const delivery = await prisma.webhookDelivery.findFirst({
      where: { endpointId: endpoint.id },
      orderBy: { createdAt: "desc" },
    });
    expect(delivery).toBeTruthy();

    const viaProcessor = await runJob("deliverWebhook", { deliveryId: delivery!.id });
    expect(viaProcessor).toMatchObject({ ok: true });

    expect(verifyWebhookSignature(ciphertext, seenBody, seenSignature)).toBe(true);
    expect(signWebhookPayload(ciphertext, seenBody)).toBe(seenSignature);

    const updated = await prisma.webhookDelivery.findUnique({ where: { id: delivery!.id } });
    expect(updated?.status).toBe("SUCCESS");

    const direct = await deliverWebhook(delivery!.id);
    expect(direct.ok).toBe(true);

    fetchMock.mockRestore();
  });
});
