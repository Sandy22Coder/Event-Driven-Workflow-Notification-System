import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export type AuthenticatedRequest = Express.Request & { userId?: string };

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.reachinbox_session as string | undefined;
  if (!token) return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret) as jwt.JwtPayload;
    if (typeof payload.sub !== "string") throw new Error("Invalid session subject");
    (req as AuthenticatedRequest).userId = payload.sub;
    next();
  } catch { next(new AppError(401, "UNAUTHORIZED", "Session is invalid or expired.")); }
};
