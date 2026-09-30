import crypto from "node:crypto";
import { CampaignStatus, EmailJobStatus } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { emailQueue, queueJobId } from "../queues/email.queue.js";
import { config } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export const createCampaign = async (userId: string, input: { name: string; subject: string; body: string; startTime?: string; delayMs: number; hourlyLimit: number; senderId: string }) => {
  const sender = await prisma.sender.findFirst({ where: { id: input.senderId, userId, isActive: true } });
  if (!sender) throw new AppError(400, "INVALID_REQUEST", "An active sender owned by the user is required.");
  return prisma.campaign.create({ data: { userId, name: input.name, subject: input.subject, body: input.body, startTime: input.startTime ? new Date(input.startTime) : null, delayMs: input.delayMs, hourlyLimit: input.hourlyLimit } });
};

export const scheduleCampaign = async (userId: string, campaignId: string, senderId: string, recipients: string[]) => {
  const campaign = await prisma.campaign.findFirst({ where: { id: campaignId, userId } });
  if (!campaign) throw new AppError(404, "NOT_FOUND", "Campaign not found.");
  const sender = await prisma.sender.findFirst({ where: { id: senderId, userId, isActive: true } });
  if (!sender) throw new AppError(400, "INVALID_REQUEST", "An active sender owned by the user is required.");
  if (recipients.length === 0) throw new AppError(400, "INVALID_REQUEST", "At least one valid recipient is required.");
  const start = campaign.startTime && campaign.startTime > new Date() ? campaign.startTime : new Date();
  const uniqueRecipients = [...new Set(recipients.map((recipient) => recipient.trim().toLowerCase()))];
  const jobs = uniqueRecipients.map((recipient, sequence) => ({ id: crypto.randomUUID(), campaignId: campaign.id, senderId: sender.id, recipient, subject: campaign.subject, body: campaign.body, scheduledAt: new Date(start.getTime() + sequence * campaign.delayMs), status: EmailJobStatus.DELAYED, sequence, idempotencyKey: crypto.createHash("sha256").update(`${campaign.id}:${recipient}`).digest("hex") }));
  const result = await prisma.$transaction(async (tx) => { const inserted = await tx.emailJob.createMany({ data: jobs, skipDuplicates: true }); await tx.campaign.update({ where: { id: campaign.id }, data: { status: CampaignStatus.ACTIVE, scheduledAt: start } }); return inserted; });
  const persisted = await prisma.emailJob.findMany({ where: { idempotencyKey: { in: jobs.map((job) => job.idempotencyKey) }, bullJobId: null }, select: { id: true, scheduledAt: true } });
  await emailQueue.addBulk(persisted.map((item) => ({ name: "send", data: { emailJobId: item.id }, opts: { jobId: queueJobId(item.id, item.scheduledAt), delay: Math.max(0, item.scheduledAt.getTime() - Date.now()), attempts: config.email.maxAttempts, backoff: { type: "exponential", delay: 5000 }, removeOnComplete: 1000, removeOnFail: 1000 } })));
  await prisma.$transaction(persisted.map((item) => prisma.emailJob.update({ where: { id: item.id }, data: { bullJobId: queueJobId(item.id, item.scheduledAt), status: item.scheduledAt > new Date() ? EmailJobStatus.DELAYED : EmailJobStatus.QUEUED } })));
  return { campaignId: campaign.id, createdJobs: result.count, startTime: start };
};
