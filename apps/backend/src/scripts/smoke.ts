import { emailQueue } from "../queues/email.queue.js";
import { getHealth } from "../services/health.service.js";

try {
  const health = await getHealth();

  if (!health.healthy) {
    throw new Error(
      `Dependency check failed: ${JSON.stringify(health.services)}`
    );
  }

  await emailQueue.waitUntilReady();
  await emailQueue.close();

  console.log(
    "Smoke checks passed: PostgreSQL, Redis, Elasticsearch, and BullMQ are reachable."
  );

  process.exit(0);
} catch (error) {
  console.error("Smoke checks failed:", error);
  process.exit(1);
}