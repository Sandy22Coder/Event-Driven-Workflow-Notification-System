import { prisma } from "../config/prisma.js";
import { createRedisHealthConnection } from "../config/redis.js";
import { elasticsearch } from "../search/elasticsearch.js";

export type ServiceState = "ok" | "unavailable";

const check = async (probe: () => Promise<unknown>, timeoutMs = 2500): Promise<ServiceState> => {
  try {
    await Promise.race([probe(), new Promise((_, reject) => setTimeout(() => reject(new Error("Health check timed out")), timeoutMs))]);
    return "ok";
  } catch { return "unavailable"; }
};

export const getHealth = async () => {
  const redis = createRedisHealthConnection();
  const [database, redisState, elasticsearchState] = await Promise.all([
    check(() => prisma.$queryRawUnsafe("SELECT 1")),
    check(async () => { await redis.connect(); await redis.ping(); }),
    check(() => elasticsearch.ping())
  ]);
  await redis.quit().catch(() => redis.disconnect());
  const services = { api: "ok" as const, database, redis: redisState, elasticsearch: elasticsearchState };
  return { services, healthy: Object.values(services).every((status) => status === "ok") };
};
