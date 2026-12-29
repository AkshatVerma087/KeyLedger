import { Router } from "express";
import { getHealth } from "../controllers/healthController.js";
import { authRouter } from "./authRoutes.js";
import { apiKeyRouter } from "./apiKeyRoutes.js";
import { usageRouter } from "./usageRoutes.js";

export const router = Router();

router.get("/health", getHealth);
router.use("/auth", authRouter);
router.use("/keys", apiKeyRouter);
router.use(usageRouter);