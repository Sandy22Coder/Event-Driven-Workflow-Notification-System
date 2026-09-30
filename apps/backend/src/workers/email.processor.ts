import type { Job } from "bullmq";
import type { EmailSendPayload } from "../queues/email.queue.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import { enqueueEmailJob } from "../queues/email.queue.js";
import { config } from "../config/env.js";
import { reserveHourlySlot, reserveSenderDelay, nextWindow } from "../services/rate-limit.service.js";
import { sendEmail } from "../integrations/email/email.service.js";
import { indexEmail } from "../search/email.index.js";
import { notifyHourlyLimit } from "../integrations/slack.service.js";

export const processEmailJob = async (job: Job<EmailSendPayload>): Promise<void> => {
  const claimed = await prisma.emailJob.updateMany({ where: { id: job.data.emailJobId, status: { in: ["QUEUED", "DELAYED", "RATE_LIMITED", "PROCESSING"] } }, data: { status: "PROCESSING", error: null } });
  if (claimed.count === 0) return;
  const emailJob = await prisma.emailJob.findUnique({ where: { id: job.data.emailJobId }, include: { sender: true, campaign: true } });
  if (!emailJob || emailJob.status === "SENT") return;
  if (!(await reserveSenderDelay(emailJob.senderId, config.email.minDelayMs))) throw new Error("Sender minimum delay is active; retrying");
  const senderHourlyLimit = Math.min(config.email.maxPerHourPerSender, emailJob.sender.hourlyLimit);
  const rate = await reserveHourlySlot(emailJob.senderId, senderHourlyLimit, emailJob.campaignId, emailJob.campaign.hourlyLimit);
  if (!rate.allowed) {
    const scheduledAt = nextWindow();
    const deferred = await prisma.emailJob.update({ where: { id: emailJob.id }, data: { status: "RATE_LIMITED", scheduledAt, error: "Hourly sender limit reached" } });
    await enqueueEmailJob({ id: emailJob.id, scheduledAt });
    await prisma.queueEvent.create({ data: { emailJobId: emailJob.id, eventType: "rate_limit.hit", metadata: { nextAvailableAt: rate.nextAvailableAt.toISOString() } } });
    await notifyHourlyLimit(emailJob.sender.userId, emailJob.sender.email, senderHourlyLimit, scheduledAt);
    logger.warn({ emailJobId: emailJob.id, senderId: emailJob.senderId }, "Email deferred by sender hourly limit");
    await indexEmail(deferred); return;
  }
  try {
    await prisma.emailJob.update({ where: { id: emailJob.id }, data: { attempts: { increment: 1 } } });
    const delivery = await sendEmail(emailJob.sender, emailJob.recipient, emailJob.subject, emailJob.body);
    const sent = await prisma.emailJob.update({ where: { id: emailJob.id }, data: { status: "SENT", sentAt: new Date(), messageId: delivery.messageId } });
    await prisma.queueEvent.create({ data: { emailJobId: emailJob.id, eventType: "job.completed", metadata: { previewUrl: delivery.previewUrl ?? null } } });
    await indexEmail(sent);
    logger.info({ emailJobId: emailJob.id, messageId: delivery.messageId }, "Email sent");
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP delivery failed";
    const attempts = await prisma.emailJob.findUnique({ where: { id: emailJob.id }, select: { attempts: true } });
    if ((attempts?.attempts ?? config.email.maxAttempts) >= config.email.maxAttempts) await prisma.emailJob.update({ where: { id: emailJob.id }, data: { status: "FAILED", error: message } });
    throw error;
  }
};
