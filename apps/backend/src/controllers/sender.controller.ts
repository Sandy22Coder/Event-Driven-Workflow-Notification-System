import type { RequestHandler } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { prisma } from "../config/prisma.js";
import { senderUsage, nextWindow } from "../services/rate-limit.service.js";
import { success } from "../types/api.js";
import { z } from "zod";
import { createSender } from "../services/sender.service.js";
import { AppError } from "../utils/app-error.js";

const createSenderSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  smtpHost: z.string().trim().min(1).max(255),
  smtpPort: z.number().int().positive(),
  smtpUsername: z.string().trim().min(1).max(255),
  smtpPassword: z.string().min(1).max(1024),
  hourlyLimit: z.number().int().positive()
});

export const createSenderController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = createSenderSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, "INVALID_REQUEST", "Sender details are invalid.");
    res.status(201).json(success(await createSender((req as AuthenticatedRequest).userId!, parsed.data)));
  } catch (error) { next(error); }
};
export const listSenders: RequestHandler = async (req, res, next) => { try { const items = await prisma.sender.findMany({ where: { userId: (req as AuthenticatedRequest).userId! }, select: { id: true, name: true, email: true, hourlyLimit: true, isActive: true } }); res.json(success(items)); } catch (error) { next(error); } };
export const senderHealth: RequestHandler = async (req, res, next) => { try { const sender = await prisma.sender.findFirst({ where: { id: String(req.params.id), userId: (req as AuthenticatedRequest).userId! }, select: { id: true, hourlyLimit: true, isActive: true } }); if (!sender) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Sender not found." } }); const usage = await senderUsage(sender.id); res.json(success({ ...sender, usage, remainingCapacity: Math.max(0, sender.hourlyLimit - usage), nextResetAt: nextWindow().toISOString() })); } catch (error) { next(error); } };
