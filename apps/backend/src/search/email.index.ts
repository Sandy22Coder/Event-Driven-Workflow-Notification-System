/** Future Phase 2 boundary for indexing completed email jobs into Elasticsearch. */
import type { EmailJob } from "@prisma/client";
import { elasticsearch } from "./elasticsearch.js";
import { logger } from "../config/logger.js";
export const EMAIL_INDEX_NAME = "email_jobs";
export const ensureEmailIndex = async () => { const exists = await elasticsearch.indices.exists({ index: EMAIL_INDEX_NAME }); if (!exists) await elasticsearch.indices.create({ index: EMAIL_INDEX_NAME, mappings: { properties: { recipient: { type: "keyword" }, subject: { type: "text" }, status: { type: "keyword" }, campaignId: { type: "keyword" }, senderId: { type: "keyword" }, scheduledAt: { type: "date" }, sentAt: { type: "date" }, createdAt: { type: "date" } } } }); };
export const indexEmail = async (job: EmailJob) => { try { await ensureEmailIndex(); await elasticsearch.index({ index: EMAIL_INDEX_NAME, id: job.id, document: { id: job.id, campaignId: job.campaignId, senderId: job.senderId, recipient: job.recipient, subject: job.subject, status: job.status, scheduledAt: job.scheduledAt, sentAt: job.sentAt, createdAt: job.createdAt } }); } catch (error) { logger.error({ err: error, emailJobId: job.id }, "Email search indexing failed"); } };
