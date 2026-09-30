import type { RequestHandler } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { createCampaign, scheduleCampaign } from "../services/campaign.service.js";
import { parseLeads } from "../services/lead-parser.service.js";
import { prisma } from "../config/prisma.js";
import { success } from "../types/api.js";

const campaignSchema = z.object({ name: z.string().min(1).max(160), subject: z.string().min(1).max(300), body: z.string().min(1), startTime: z.string().datetime().optional(), delayMs: z.number().int().nonnegative(), hourlyLimit: z.number().int().positive(), senderId: z.string().uuid() });
export const createCampaignController: RequestHandler = async (req, res, next) => { try { res.status(201).json(success(await createCampaign((req as AuthenticatedRequest).userId!, campaignSchema.parse(req.body)))); } catch (error) { next(error); } };
export const listCampaignsController: RequestHandler = async (req, res, next) => { try { res.json(success(await prisma.campaign.findMany({ where: { userId: (req as AuthenticatedRequest).userId! }, orderBy: { createdAt: "desc" } }))); } catch (error) { next(error); } };
export const getCampaignController: RequestHandler = async (req, res, next) => { try { const item = await prisma.campaign.findFirst({ where: { id: String(req.params.id), userId: (req as AuthenticatedRequest).userId! }, include: { _count: { select: { emailJobs: true } } } }); res.json(success(item)); } catch (error) { next(error); } };
export const scheduleCampaignController: RequestHandler = async (req, res, next) => { try { const body = z.object({ senderId: z.string().uuid(), recipients: z.array(z.string().email()).min(1).max(10000) }).parse(req.body); res.status(202).json(success(await scheduleCampaign((req as AuthenticatedRequest).userId!, String(req.params.id), body.senderId, [...new Set(body.recipients.map((email) => email.trim().toLowerCase()))]))); } catch (error) { next(error); } };
export const parseLeadsController: RequestHandler = (req, res, next) => { try { const input = z.object({ content: z.string().min(1).max(5_000_000), format: z.enum(["csv", "text"]) }).parse(req.body); res.json(success(parseLeads(input.content, input.format))); } catch (error) { next(error); } };
