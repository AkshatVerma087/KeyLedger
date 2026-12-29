import { config } from "../config/config.js";
import { ForbiddenError } from "../errors/AppError.js";

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

export function checkOrigin(req, res, next) {
    const isSafe = SAFE_METHODS.includes(req.method);

    if (!isSafe && req.get("Origin") !== config.server.appOrigin) {
        throw new ForbiddenError("Requests from this origin are not allowed", "BAD_ORIGIN");
    }

    next();
}