import { logger } from "../logger/logger.js";
import { recordRequest } from "../services/usageService.js";

export function usageLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    if (!req.apiKey) return;

    recordRequest(req.apiKey, {
      method: req.method,
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      latencyMs: Date.now() - start,
    }).catch((err) => logger.error({ err }, "Could not save request log"));
  });

  next();
}
