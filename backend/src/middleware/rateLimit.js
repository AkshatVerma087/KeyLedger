import { TooManyRequestsError } from "../errors/AppError.js";
import { checkRateLimit } from "../services/rateLimitService.js";

export async function rateLimit(req, res, next) {
    const { limitPerMinute } = req.apiKey;
    const { isAllowed, remaining, retryAfter } = await checkRateLimit(req.apiKey);

    res.set("X-RateLimit-Limit", limitPerMinute);
    res.set("X-RateLimit-Remaining", remaining);
    

    if (!isAllowed) {
        const message = `Limit of ${limitPerMinute} requests per minute exceeded. Retry after ${retryAfter} seconds.`;
        throw new TooManyRequestsError(message, "RATE_LIMITED", retryAfter);
    }

    next();
}