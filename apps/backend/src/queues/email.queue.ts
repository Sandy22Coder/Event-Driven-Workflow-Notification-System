import { Queue } from "bullmq";
import { EmailJobStatus } from "@prisma/client";
import { createRedisConnection } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import { config } from "../config/env.js";

export const EMAIL_SEND_QUEUE = "email-send";
const connection = createRedisConnection();
let redisErrorLogged = false;
connection.on("error", (error: { code?: string }) => {
  if (!redisErrorLogged) {
    redisErrorLogged = true;
    logger.warn({ code: error.code }, "Email queue Redis connection unavailable");
  }
});

export type EmailSendPayload = { emailJobId: string };
export const emailQueue = new Queue<EmailSendPayload>(EMAIL_SEND_QUEUE, { connection });

export const queueJobId = (emailJobId: string, scheduledAt: Date) => `${emailJobId}-${scheduledAt.getTime()}`;

export const enqueueEmailJob = async (emailJob: { id: string; scheduledAt: Date }) => {
  const bullJobId = queueJobId(emailJob.id, emailJob.scheduledAt);
  await emailQueue.add("send", { emailJobId: emailJob.id }, { jobId: bullJobId, delay: Math.max(0, emailJob.scheduledAt.getTime() - Date.now()), attempts: config.email.maxAttempts, backoff: { type: "exponential", delay: 5000 }, removeOnComplete: 1000, removeOnFail: 1000 });
  await prisma.emailJob.update({ where: { id: emailJob.id }, data: { bullJobId } });
};

const isRunnableState = (state: string) => ["active", "waiting", "delayed", "prioritized", "paused"].includes(state);

export const reconcilePendingEmailJobs = async () => {
  const jobs = await prisma.emailJob.findMany({ where: { status: { in: [EmailJobStatus.QUEUED, EmailJobStatus.DELAYED, EmailJobStatus.RATE_LIMITED, EmailJobStatus.PROCESSING] } }, select: { id: true, scheduledAt: true, bullJobId: true }, take: 1000 });
  let reconciled = 0;
  for (const job of jobs) {
    const expectedId = queueJobId(job.id, job.scheduledAt);
    const queueJob = job.bullJobId === expectedId ? await emailQueue.getJob(expectedId) : undefined;
    if (queueJob && isRunnableState(await queueJob.getState())) continue;
    if (queueJob) await queueJob.remove();
    await prisma.emailJob.update({ where: { id: job.id }, data: { status: job.scheduledAt > new Date() ? EmailJobStatus.DELAYED : EmailJobStatus.QUEUED, error: "Recovered after worker restart" } });
    await enqueueEmailJob(job); reconciled++;
  }
  if (reconciled > 0) logger.warn({ reconciled }, "Recovered persisted email jobs missing from BullMQ");
  return reconciled;
};
