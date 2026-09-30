import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import { config } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { queueDashboardRouter } from "./queues/dashboard.js";
import { apiRouter } from "./routes/api.routes.js";
import { healthRouter } from "./routes/health.routes.js";

export const createApp = () => {
  const app = express();
  const corsOptions = {
    origin: config.frontendUrl,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  };
  app.disable("x-powered-by");
  app.use((req, _res, next) => {
    logger.info({ method: req.method, path: req.path }, "Incoming request");
    next();
  });
  app.use(cors(corsOptions));
  app.options("*", cors(corsOptions));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use("/health", healthRouter);
  app.use("/api", apiRouter);
  app.use("/admin/queues", queueDashboardRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};
