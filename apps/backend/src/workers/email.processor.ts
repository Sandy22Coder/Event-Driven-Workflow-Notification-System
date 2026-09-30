import type { Job } from "bullmq";
import type { EmailSendPayload } from "../queues/email.queue.js";
import { logger } from "../config/logger.js";

/** Phase 1 only establishes this boundary; delivery moves here in Phase 2. */
export const processEmailJob = async (job: Job<EmailSendPayload>): Promise<void> => {
  logger.info({ bullJobId: job.id, emailJobId: job.data.emailJobId }, "Email worker received placeholder job");
};
