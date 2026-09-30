import type { RequestHandler } from "express";
import { getHealth } from "../services/health.service.js";
import { success } from "../types/api.js";

export const healthController: RequestHandler = async (_req, res, next) => {
  try {
    const health = await getHealth();
    res.status(health.healthy ? 200 : 503).json(success({ status: health.healthy ? "ok" : "degraded", services: health.services }));
  } catch (error) { next(error); }
};
