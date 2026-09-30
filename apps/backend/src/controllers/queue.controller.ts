import type { RequestHandler } from "express";
import { emailQueue } from "../queues/email.queue.js";
import { success } from "../types/api.js";
export const queueStats: RequestHandler = async (_req, res, next) => { try { res.json(success({ queue: "email-send", counts: await emailQueue.getJobCounts("waiting", "delayed", "active", "completed", "failed") })); } catch (error) { next(error); } };
