import { Router } from "express";
import { login, logout, logoutAll, me, signup, refresh } from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, signupSchema } from "../validators/authValidator.js";

export const authRouter = Router();

authRouter.post("/signup", validate(signupSchema), signup);
authRouter.post("/login", validate(loginSchema), login);
authRouter.post("/logout", logout);
authRouter.post("/logout-all", requireAuth, logoutAll);
authRouter.get("/me", requireAuth, me);
authRouter.post("/refresh", refresh);