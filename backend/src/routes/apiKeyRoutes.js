import { Router } from "express";
import { createKey, listKeys, revokeKey, endOldKey, rotateKey } from "../controllers/apiKeyController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validate } from "../middleware/validate.js";
import { createKeySchema } from "../validators/apiKeyValidator.js";

export const apiKeyRouter = Router();

apiKeyRouter.use(requireAuth);

apiKeyRouter.post("/", validate(createKeySchema), createKey);
apiKeyRouter.get("/", listKeys);
apiKeyRouter.post("/:id/revoke", revokeKey);
apiKeyRouter.post("/:id/rotate", rotateKey);
apiKeyRouter.delete("/:id/previous", endOldKey);