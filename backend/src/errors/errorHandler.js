import { ZodError } from "zod";
import { AppError, BadRequestError, ConflictError, NotFoundError } from "./AppError.js";
import { logger } from "../logger/logger.js";

function toAppError(err) {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      error: issue.message,
    }));
    return new BadRequestError("Validation failed", "VALIDATION_FAILED", errors);
  }

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, error: e.message }));
    return new BadRequestError("Validation failed", "VALIDATION_FAILED", errors);
  }

  if (err.type === "entity.parse.failed") return new BadRequestError("Body is not valid JSON", "INVALID_JSON");
  if (err.type === "entity.too.large") return new AppError(413, "PAYLOAD_TOO_LARGE", "Body is too large");
  if (err.name === "CastError") return new NotFoundError();
  if (err.code === 11000 && err.keyPattern?.username) return new ConflictError("Username already registered", "USERNAME_TAKEN");

  return new AppError(500, "INTERNAL_SERVER_ERROR", "Something went wrong");
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const appError = toAppError(err);

  if (appError.status >= 500) {
    logger.error({ err, requestId: req.id }, "Request failed");
  }

  if (appError.retryAfter) {
    res.set("Retry-After", String(appError.retryAfter));
  }

  res.status(appError.status).json({
    error: {
      code: appError.code,
      message: appError.message,
      errors: appError.errors.length ? appError.errors : undefined,
      retryAfter: appError.retryAfter,
      requestId: req.id,
    },
  });
}