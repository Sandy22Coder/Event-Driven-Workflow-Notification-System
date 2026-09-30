import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";

dotenv.config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });

const optionalUrl = z.string().url().optional().or(z.literal(""));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().url(),
  REDIS_HOST: z.string().min(1).default("localhost"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_TLS: z.string().default("false").transform((value) => value === "true"),
  ELASTICSEARCH_URL: z.string().url(),
  ELASTICSEARCH_USERNAME: z.string().optional(),
  ELASTICSEARCH_PASSWORD: z.string().optional(),
  ELASTICSEARCH_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: optionalUrl,
  SLACK_CLIENT_ID: z.string().optional(),
  SLACK_CLIENT_SECRET: z.string().optional(),
  SLACK_REDIRECT_URI: optionalUrl,
  ETHEREAL_HOST: z.string().optional(),
  ETHEREAL_PORT: z.coerce.number().int().positive().optional(),
  ETHEREAL_USERNAME: z.string().optional(),
  ETHEREAL_PASSWORD: z.string().optional(),
  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(5),
  MIN_EMAIL_DELAY_MS: z.coerce.number().int().nonnegative().default(1000),
  MAX_EMAILS_PER_HOUR_PER_SENDER: z.coerce.number().int().positive().default(100),
  EMAIL_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
  SESSION_SECRET: z.string().min(16),
  JWT_SECRET: z.string().min(16)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
}

const env = parsed.data;

export const config = {
  environment: env.NODE_ENV,
  port: env.PORT,
  frontendUrl: env.FRONTEND_URL,
  database: { url: env.DATABASE_URL },
  redis: { host: env.REDIS_HOST, port: env.REDIS_PORT, password: env.REDIS_PASSWORD || undefined, tls: env.REDIS_TLS },
  elasticsearch: { node: env.ELASTICSEARCH_URL, username: env.ELASTICSEARCH_USERNAME || undefined, password: env.ELASTICSEARCH_PASSWORD || undefined, requestTimeoutMs: env.ELASTICSEARCH_REQUEST_TIMEOUT_MS },
  worker: { concurrency: env.WORKER_CONCURRENCY },
  email: { minDelayMs: env.MIN_EMAIL_DELAY_MS, maxPerHourPerSender: env.MAX_EMAILS_PER_HOUR_PER_SENDER, maxAttempts: env.EMAIL_MAX_ATTEMPTS },
  oauth: {
    google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, callbackUrl: env.GOOGLE_CALLBACK_URL || undefined },
    slack: { clientId: env.SLACK_CLIENT_ID, clientSecret: env.SLACK_CLIENT_SECRET, redirectUri: env.SLACK_REDIRECT_URI || undefined }
  },
  auth: { sessionSecret: env.SESSION_SECRET, jwtSecret: env.JWT_SECRET }
} as const;
