import { prisma } from "../config/prisma.js";
import { createRedisConnection } from "../config/redis.js";
import { logger } from "../config/logger.js";

const redis = createRedisConnection();
export const notifyHourlyLimit = async (userId: string, senderEmail: string, limit: number, nextWindow: Date) => {
  try {
    const integration = await prisma.slackIntegration.findFirst({ where: { userId } });
    if (!integration) return;
    if (!integration.channelId) { logger.warn({ integrationId: integration.id, teamId: integration.teamId }, "Slack rate-limit notification skipped because no channel is configured"); return; }
    const key = `slack:rate-limit:${userId}:${senderEmail}:${nextWindow.toISOString()}`;
    if ((await redis.set(key, "1", "PX", 3600000, "NX")) !== "OK") return;
    const response = await fetch("https://slack.com/api/chat.postMessage", { method: "POST", headers: { Authorization: `Bearer ${integration.accessToken}`, "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ channel: integration.channelId, text: `Sender ${senderEmail} reached its hourly limit (${limit}). Deferred email jobs will resume at ${nextWindow.toISOString()}.` }) });
    const payload = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
    if (!response.ok || payload?.ok !== true) logger.warn({ status: response.status, slackError: payload?.error }, "Slack rate-limit notification failed");
  } catch (error) { logger.warn({ err: error }, "Slack rate-limit notification failed"); }
};
