import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import { logger } from "../config/logger.js";

export const EMAIL_SEND_QUEUE = "email-send";
const connection = createRedisConnection();
let redisErrorLogged = false;
connection.on("error", (error: { code?: string }) => {
  if (!redisErrorLogged) {
    redisErrorLogged = true;
    logger.warn({ code: error.code }, "Email queue Redis connection unavailable");
  }
});

export type EmailSendPayload = { emailJobId: string };
export const emailQueue = new Queue<EmailSendPayload>(EMAIL_SEND_QUEUE, { connection });
