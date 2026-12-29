import crypto from "node:crypto";
import { redis } from "../database/redis.js";
import { logger } from "../logger/logger.js";

const WINDOW = 60 * 1000;


export async function checkRateLimit(apiKey) {
    const limit = apiKey.limitPerMinute;
    const key = `rate:${apiKey.id}`;
    const now = Date.now();
    const id = crypto.randomUUID();

    try {
        const [, , count, [oldest]] = await redis
        .multi()
        .zRemRangeByScore(key, 0, now - WINDOW)
        .zAdd(key, { score: now, value: id })
        .zCard(key)
        .zRangeWithScores(key, 0, 0)
        .pExpire(key, WINDOW)
        .exec();

        const isAllowed = count <= limit;
        if (!isAllowed) {
            await redis.zRem(key, id);
        }

        return {
            isAllowed,
            remaining: Math.max(0, limit - count),
            retryAfter: Math.ceil((oldest.score + WINDOW - now) / 1000),
        };
    } catch (err) {
        logger.error({err}, "Rate limit check failed, allowing request");
        return {
            isAllowed: true,
            remaining: limit,
            retryAfter: 0,
        }
    }
} 