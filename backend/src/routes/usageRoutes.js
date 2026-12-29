import { Router } from "express";
import { getLogs, getUsage } from "../controllers/usageController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validate } from "../middleware/validate.js";
import { logsSchema, usageSchema } from "../validators/usageValidator.js";

export const usageRouter = Router();

usageRouter.get("/usage", requireAuth, validate(usageSchema, "query"), getUsage);
usageRouter.get("/logs", requireAuth, validate(logsSchema, "query"), getLogs);
