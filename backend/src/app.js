import path from "node:path";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { config } from "./config/config.js";
import { NotFoundError } from "./errors/AppError.js";
import { errorHandler } from "./errors/errorHandler.js";
import { requestId } from "./middleware/requestId.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { usageLogger } from "./middleware/usageLogger.js";
import { router } from "./routes/index.js";
import { sampleRouter } from "./sample/sampleRoutes.js";
import { checkOrigin } from "./middleware/checkOrigin.js";
import { serveFrontend } from "./middleware/serveFrontend.js";

const FRONTEND_BUILD = path.resolve(import.meta.dirname, "../../frontend/dist");

export const app = express();


if(config.primary.isProduction) app.set("trust proxy", 1);

app.use(requestId);
app.use(requestLogger);
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());


app.use("/api", checkOrigin, router);
app.use("/v1", usageLogger, sampleRouter);

const routeNotFound = () => {
    throw new NotFoundError("Route not found");
};

// An unknown API route must not get the React app as its answer.
app.use(["/api", "/v1"], routeNotFound);
app.use(serveFrontend(FRONTEND_BUILD));
app.use(routeNotFound);

app.use(errorHandler);