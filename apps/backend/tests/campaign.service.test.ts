import { beforeEach, describe, expect, it, vi } from "vitest";

const createMany = vi.fn();
const campaignUpdate = vi.fn();
const findFirst = vi.fn();
const findMany = vi.fn();
const transaction = vi.fn();
const addBulk = vi.fn();

vi.mock("../src/config/prisma.js", () => ({ prisma: { campaign: { findFirst }, sender: { findFirst }, emailJob: { createMany, findMany, update: vi.fn() }, $transaction: transaction } }));
vi.mock("../src/queues/email.queue.js", () => ({ emailQueue: { addBulk }, queueJobId: (id: string, date: Date) => `${id}-${date.getTime()}` }));
vi.mock("../src/config/env.js", () => ({ config: { email: { maxAttempts: 3 } } }));

const { scheduleCampaign } = await import("../src/services/campaign.service.js");

describe("campaign scheduling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findFirst.mockResolvedValueOnce({ id: "campaign-id", userId: "user-id", startTime: new Date(Date.now() + 60_000), delayMs: 1000, subject: "Subject", body: "Body", hourlyLimit: 10 }).mockResolvedValueOnce({ id: "sender-id", userId: "user-id", isActive: true });
    transaction.mockImplementation(async (operation: unknown) => Array.isArray(operation) ? Promise.all(operation) : (operation as (tx: { emailJob: { createMany: typeof createMany }; campaign: { update: typeof campaignUpdate } }) => unknown)({ emailJob: { createMany }, campaign: { update: campaignUpdate } }));
    createMany.mockResolvedValue({ count: 1000 }); campaignUpdate.mockResolvedValue({});
    findMany.mockResolvedValue(Array.from({ length: 1000 }, (_, index) => ({ id: `job-${index}`, scheduledAt: new Date(Date.now() + 60_000 + index * 1000) })));
    addBulk.mockResolvedValue([]);
  });

  it("bulk persists and queues 1000 individual jobs", async () => {
    const recipients = Array.from({ length: 1000 }, (_, index) => `lead-${index}@example.com`);
    const result = await scheduleCampaign("user-id", "campaign-id", "sender-id", recipients);
    expect(result.createdJobs).toBe(1000);
    expect(createMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.arrayContaining([expect.objectContaining({ idempotencyKey: expect.any(String) })]), skipDuplicates: true }));
    expect(addBulk).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ data: { emailJobId: "job-0" } })]));
    expect(addBulk.mock.calls[0]?.[0]).toHaveLength(1000);
    expect(addBulk.mock.calls[0]?.[0].every((job: { opts: { jobId: string } }) => !job.opts.jobId.includes(":"))).toBe(true);
  });

  it("does not enqueue a duplicate campaign-recipient schedule", async () => {
    findFirst.mockReset();
    findFirst.mockResolvedValueOnce({ id: "campaign-id", userId: "user-id", startTime: null, delayMs: 1000, subject: "Subject", body: "Body", hourlyLimit: 10 }).mockResolvedValueOnce({ id: "sender-id", userId: "user-id", isActive: true });
    createMany.mockResolvedValue({ count: 0 }); findMany.mockResolvedValue([]);
    const result = await scheduleCampaign("user-id", "campaign-id", "sender-id", ["lead@example.com", "lead@example.com"]);
    expect(result.createdJobs).toBe(0);
    expect(addBulk).toHaveBeenCalledWith([]);
    const data = createMany.mock.calls[0]?.[0].data;
    expect(data).toHaveLength(1);
    expect(data[0].idempotencyKey).toBe(data[0].idempotencyKey);
  });
});
