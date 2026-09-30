import pino from "pino";
import { config } from "./env.js";

export const logger = pino({ level: config.environment === "production" ? "info" : "debug", base: undefined, redact: ["req.headers.authorization", "password", "accessToken"] });
