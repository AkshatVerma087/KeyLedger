import { app } from "./src/app.js";
import { config } from "./src/config/config.js";
import { connectDatabase } from "./src/database/database.js";
import { logger } from "./src/logger/logger.js";

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Server crashed");
  process.exit(1);
});

await connectDatabase();

app.listen(config.server.port, () => {
  logger.info(`Server running on port ${config.server.port}`);
});