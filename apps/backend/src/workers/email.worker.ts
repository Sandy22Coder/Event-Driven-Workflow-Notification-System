import { Worker } from "bullmq";
import { config } from "../config/env.js";
import { logger } from "../config/logger.js";
import { createRedisConnection } from "../config/redis.js";
import { EMAIL_SEND_QUEUE } from "../queues/email.queue.js";
import { processEmailJob } from "./email.processor.js";
import { reconcilePendingEmailJobs } from "../queues/email.queue.js";

const worker = new Worker(EMAIL_SEND_QUEUE, processEmailJob, { connection: createRedisConnection(), concurrency: config.worker.concurrency });
worker.on("ready", () => { void reconcilePendingEmailJobs().catch((error) => logger.error({ err: error }, "Email job recovery failed")); logger.info({ concurrency: config.worker.concurrency }, "Email worker is ready"); });
worker.on("error", (error) => logger.error({ err: error }, "Email worker error"));

const shutdown = async () => { await worker.close(); process.exit(0); };
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
