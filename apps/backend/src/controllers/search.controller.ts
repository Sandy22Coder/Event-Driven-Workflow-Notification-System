import type { RequestHandler } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { prisma } from "../config/prisma.js";
import { elasticsearch } from "../search/elasticsearch.js";
import { EMAIL_INDEX_NAME } from "../search/email.index.js";
import { success } from "../types/api.js";
export const searchEmails: RequestHandler = async (req, res, next) => { try { const campaignIds = (await prisma.campaign.findMany({ where: { userId: (req as AuthenticatedRequest).userId! }, select: { id: true } })).map((campaign) => campaign.id); const query = typeof req.query.q === "string" ? req.query.q : ""; const result = await elasticsearch.search({ index: EMAIL_INDEX_NAME, from: Math.max(0, (Number(req.query.page) || 1) - 1) * 50, size: 50, query: { bool: { filter: [{ terms: { campaignId: campaignIds } }, ...(typeof req.query.status === "string" ? [{ term: { status: req.query.status } }] : [])], must: query ? [{ multi_match: { query, fields: ["recipient^2", "subject"] } }] : [{ match_all: {} }] } } }); res.json(success({ items: result.hits.hits.map((hit) => hit._source), total: typeof result.hits.total === "number" ? result.hits.total : result.hits.total?.value ?? 0 })); } catch (error) { next(error); } };
