import type { RequestHandler } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { prisma } from "../config/prisma.js";
import type { Prisma } from "@prisma/client";
import { success } from "../types/api.js";
const page = (value: unknown) => Math.max(1, Number(value) || 1);
export const listEmails = (sent: boolean): RequestHandler => async (req, res, next) => { try { const p = page(req.query.page); const where: Prisma.EmailJobWhereInput = { campaign: { userId: (req as AuthenticatedRequest).userId! }, status: { in: sent ? ["SENT", "FAILED"] : ["QUEUED", "DELAYED", "RATE_LIMITED", "PROCESSING"] }, ...(typeof req.query.campaignId === "string" ? { campaignId: req.query.campaignId } : {}), ...(typeof req.query.senderId === "string" ? { senderId: req.query.senderId } : {}) }; const [items, total] = await Promise.all([prisma.emailJob.findMany({ where, orderBy: { scheduledAt: "asc" }, skip: (p - 1) * 50, take: 50 }), prisma.emailJob.count({ where })]); res.json(success({ items, pagination: { page: p, pageSize: 50, total } })); } catch (error) { next(error); } };
export const getEmail: RequestHandler = async (req, res, next) => { try { res.json(success(await prisma.emailJob.findFirst({ where: { id: String(req.params.id), campaign: { userId: (req as AuthenticatedRequest).userId! } }, include: { queueEvents: true } }))); } catch (error) { next(error); } };
