import { logger } from "../logger/logger.js";

export function requestLogger(req, res, next) {
    const start = Date.now();

    res.on("finish", () => {
        const data = {
            requestId: req.id,
            method: req.method,
            path: req.originalUrl.split("?")[0],
            status: res.statusCode,
            latencyMs: Date.now() - start,
        };

        if (res.statusCode >= 500) {
            logger.error(data, "Request failed");
        }else if (res.statusCode >= 400) {
            logger.warn(data, "Request failed");
        }else{
            logger.info(data, "Request completed successfully")
        }
    });

    next();
}