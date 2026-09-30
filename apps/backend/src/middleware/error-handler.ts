import type { ErrorRequestHandler, RequestHandler } from "express";
import { config } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/app-error.js";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} was not found.` } });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const knownError = error instanceof AppError;
  const statusCode = knownError ? error.statusCode : 500;
  const code = knownError ? error.code : "INTERNAL_ERROR";
  logger.error({ err: error, statusCode, code }, "Request failed");
  res.status(statusCode).json({ success: false, error: { code, message: knownError || config.environment !== "production" ? error.message : "An unexpected error occurred." } });
};
