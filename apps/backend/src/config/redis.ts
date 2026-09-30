import { Redis } from "ioredis";
import { config } from "./env.js";

export const createRedisConnection = (): Redis => new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  ...(config.redis.tls ? { tls: {} } : {}),
  maxRetriesPerRequest: null,
  enableReadyCheck: true
});

export const createRedisHealthConnection = (): Redis => new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  ...(config.redis.tls ? { tls: {} } : {}),
  lazyConnect: true,
  connectTimeout: 2000,
  maxRetriesPerRequest: 1,
  retryStrategy: () => null
});
