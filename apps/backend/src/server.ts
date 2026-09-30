import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { logger } from "./config/logger.js";

const app = createApp();
const server = app.listen(config.port, () => logger.info({ port: config.port }, "API server listening"));
const shutdown = () => server.close(() => process.exit(0));
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
