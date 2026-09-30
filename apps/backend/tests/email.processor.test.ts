import { beforeEach, describe, expect, it, vi } from "vitest";

const updateMany = vi.fn();
const findUnique = vi.fn();
const reserveSenderDelay = vi.fn();
const reserveHourlySlot = vi.fn();
const enqueueEmailJob = vi.fn();
vi.mock("../src/config/prisma.js", () => ({ prisma: { emailJob: { updateMany, findUnique, update: vi.fn() }, queueEvent: { create: vi.fn() } } }));
vi.mock("../src/services/rate-limit.service.js", () => ({ reserveSenderDelay, reserveHourlySlot, nextWindow: () => new Date("2026-10-01T00:00:00Z") }));
vi.mock("../src/config/env.js", () => ({ config: { email: { minDelayMs: 2000, maxPerHourPerSender: 100, maxAttempts: 3 } } }));
vi.mock("../src/queues/email.queue.js", () => ({ enqueueEmailJob }));
vi.mock("../src/integrations/email/email.service.js", () => ({ sendEmail: vi.fn() }));
vi.mock("../src/search/email.index.js", () => ({ indexEmail: vi.fn() }));
vi.mock("../src/integrations/slack.service.js", () => ({ notifyHourlyLimit: vi.fn() }));
vi.mock("../src/config/logger.js", () => ({ logger: { info: vi.fn(), warn: vi.fn() } }));

const { processEmailJob } = await import("../src/workers/email.processor.js");

describe("email worker limits", () => {
  beforeEach(() => { vi.clearAllMocks(); updateMany.mockResolvedValue({ count: 1 }); reserveSenderDelay.mockResolvedValue(false); });

  it("uses the sender/global cap and the campaign cap in the shared atomic reservation", async () => {
    reserveSenderDelay.mockResolvedValue(true);
    reserveHourlySlot.mockResolvedValue({ allowed: false, nextAvailableAt: new Date("2026-10-01T00:00:00Z") });
    findUnique.mockResolvedValue({ id: "job", campaignId: "campaign", senderId: "sender", status: "PROCESSING", sender: { userId: "user", email: "sales@example.com", hourlyLimit: 40 }, campaign: { hourlyLimit: 12 } });
    await processEmailJob({ data: { emailJobId: "job" } } as never);
    expect(reserveSenderDelay).toHaveBeenCalledWith("sender", 2000);
    expect(reserveHourlySlot).toHaveBeenCalledWith("sender", 40, "campaign", 12);
    expect(enqueueEmailJob).toHaveBeenCalledWith({ id: "job", scheduledAt: new Date("2026-10-01T00:00:00.000Z") });
  });
});
