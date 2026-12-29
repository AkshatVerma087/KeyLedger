import { app } from "./src/app.js";
import { config } from "./src/config/config.js";
import { connectDatabase } from "./src/database/database.js";
import { logger } from "./src/logger/logger.js";
import { connectRedis } from "./src/database/redis.js";

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Server crashed");
  process.exit(1);
});

await connectDatabase();
// Not awaited: without Redis the server still starts, with no rate limit.
connectRedis().catch((err) => logger.error({ err }, "Redis connection failed"));

app.listen(config.server.port, () => {
  logger.info(`Server running on port ${config.server.port}`);
});