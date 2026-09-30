import { beforeEach, describe, expect, it, vi } from "vitest";

const queue = { add: vi.fn(), getJob: vi.fn() };
const update = vi.fn();
const findMany = vi.fn();
vi.mock("../src/config/redis.js", () => ({ createRedisConnection: () => ({ on: vi.fn() }) }));
vi.mock("bullmq", () => ({ Queue: class { constructor() { return queue; } } }));
vi.mock("../src/config/prisma.js", () => ({ prisma: { emailJob: { update, findMany } } }));
vi.mock("../src/config/env.js", () => ({ config: { email: { maxAttempts: 3 } } }));
vi.mock("../src/config/logger.js", () => ({ logger: { warn: vi.fn() } }));

const { queueJobId, reconcilePendingEmailJobs } = await import("../src/queues/email.queue.js");

describe("BullMQ email job IDs", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("is deterministic, safe, and changes only when the scheduled time changes", () => {
    const scheduledAt = new Date("2026-10-01T12:00:00.000Z");
    const first = queueJobId("4abdc208-6ecf-4fbd-a676-acde5706fb3b", scheduledAt);
    expect(first).toBe(queueJobId("4abdc208-6ecf-4fbd-a676-acde5706fb3b", scheduledAt));
    expect(first).not.toContain(":");
    expect(first).toMatch(/^[a-zA-Z0-9-]+$/);
    expect(first).not.toBe(queueJobId("4abdc208-6ecf-4fbd-a676-acde5706fb3b", new Date(scheduledAt.getTime() + 3600000)));
  });

  it("leaves an active PROCESSING job alone during worker restart recovery", async () => {
    const scheduledAt = new Date(Date.now() - 1000);
    const id = "4abdc208-6ecf-4fbd-a676-acde5706fb3b";
    findMany.mockResolvedValue([{ id, scheduledAt, bullJobId: queueJobId(id, scheduledAt) }]);
    queue.getJob.mockResolvedValue({ getState: vi.fn().mockResolvedValue("active"), remove: vi.fn() });
    await expect(reconcilePendingEmailJobs()).resolves.toBe(0);
    expect(queue.add).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("reclaims a missing PROCESSING job with its same deterministic ID", async () => {
    const scheduledAt = new Date(Date.now() - 1000);
    const id = "4abdc208-6ecf-4fbd-a676-acde5706fb3b";
    findMany.mockResolvedValue([{ id, scheduledAt, bullJobId: queueJobId(id, scheduledAt) }]);
    queue.getJob.mockResolvedValue(undefined);
    await expect(reconcilePendingEmailJobs()).resolves.toBe(1);
    expect(queue.add).toHaveBeenCalledWith("send", { emailJobId: id }, expect.objectContaining({ jobId: queueJobId(id, scheduledAt) }));
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "QUEUED" }) }));
  });

  it("replaces a terminal BullMQ job for a stale PROCESSING row", async () => {
    const scheduledAt = new Date(Date.now() - 1000);
    const id = "4abdc208-6ecf-4fbd-a676-acde5706fb3b";
    const remove = vi.fn();
    findMany.mockResolvedValue([{ id, scheduledAt, bullJobId: queueJobId(id, scheduledAt) }]);
    queue.getJob.mockResolvedValue({ getState: vi.fn().mockResolvedValue("completed"), remove });
    await expect(reconcilePendingEmailJobs()).resolves.toBe(1);
    expect(remove).toHaveBeenCalledOnce();
    expect(queue.add).toHaveBeenCalledWith("send", { emailJobId: id }, expect.objectContaining({ jobId: queueJobId(id, scheduledAt) }));
  });
});
