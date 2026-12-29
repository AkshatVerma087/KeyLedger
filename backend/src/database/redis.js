import { createClient } from "redis";
import { config } from "../config/config.js";
import { logger } from "../logger/logger.js";

export const redis = createClient({
    url: config.redis.url,
    disableOfflineQueue: true,
});

redis.on("error", (err) => {
    logger.error({ err }, "Redis error");
});

export async function connectRedis() {
    await redis.connect();
    logger.info("Redis connected");
}