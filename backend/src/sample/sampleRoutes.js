import { Router } from "express";
import { z } from "zod";
import { rateLimit } from "../middleware/rateLimit.js";
import { requireApiKey } from "../middleware/requireApiKey.js";
import { validate } from "../middleware/validate.js";
import { getWeather } from "./weatherService.js";

const weatherSchema = z.strictObject({
  lat: z.string().trim().min(1).pipe(z.coerce.number().min(-90).max(90)),
  lon: z.string().trim().min(1).pipe(z.coerce.number().min(-180).max(180)),
});

export const sampleRouter = Router();

sampleRouter.get(
  "/read/weather",
  requireApiKey("read"),
  rateLimit,
  validate(weatherSchema, "query"),
  async (req, res) => {
    const weather = await getWeather(req.valid.lat, req.valid.lon);
    res.json(weather);
  }
);
