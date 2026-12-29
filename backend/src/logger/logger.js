import pino from "pino";
import { config } from "../config/config.js";

const isDevelopment = config.primary.env === "development";

export const logger = pino({
  level: config.logging.level,
  base: {
    service: "APILedger",
    environment: config.primary.env,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  transport: isDevelopment
    ? { target: "pino-pretty", options: { translateTime: "SYS:yyyy-mm-dd HH:MM:ss" } }
    : undefined,
});