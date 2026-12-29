import { Router } from "express";
import { getHealth } from "../controllers/healthController.js";
import { authRouter } from "./authRoutes.js";

export const router = Router();

router.get("/health", getHealth);
router.use("/auth", authRouter);