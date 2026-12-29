import { redis } from "../database/redis.js";
import { logger } from "../logger/logger.js";
import { TooManyRequestsError } from "../errors/AppError.js";

const WINDOW_SECONDS = 15 * 60; // 15 minutes
const MAX_PER_USER = 5;
const MAX_PER_IP = 30;

const userKey = (ip, username) => `login:${ip}:${username}`;

async function countAttempt(key, max) {
    let count, secondsLeft;

    try {
        [, count, secondsLeft] = await redis
            .multi()
            .set(key, 0, { NX: true, EX: WINDOW_SECONDS })
            .incr(key)
            .ttl(key)
            .exec();

    }catch (err) {
        logger.error({err}, "Login limit check failed, allowing attempt")
        return;
    }

    if (count > max) {
        throw new TooManyRequestsError(
            `Too many login attempts. Try again in ${secondsLeft} seconds.`,
            "TOO_MANY_ATTEMPTS",
            secondsLeft
        );
    }
}


export const countUserAttempt = (ip, username) => countAttempt(userKey(ip, username), MAX_PER_USER);
export const countIpAttempt = (ip) => countAttempt(`attempts:${ip}`, MAX_PER_IP);

export async function clearLoginAttempts(ip, username) {
  try {
    await redis.del(userKey(ip, username));
  } catch (err) {
    logger.error({ err }, "Could not clear login attempts");
  }
}