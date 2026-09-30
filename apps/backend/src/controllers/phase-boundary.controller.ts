import type { RequestHandler } from "express";
export const phaseTwoPending = (feature: string): RequestHandler => (_req, res) => {
  res.status(501).json({ success: false, error: { code: "NOT_IMPLEMENTED", message: `${feature} is intentionally not implemented in Phase 1.` } });
};
