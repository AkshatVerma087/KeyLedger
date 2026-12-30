import { Router } from "express";
import { z } from "zod";
import { rateLimit } from "../middleware/rateLimit.js";
import { requireApiKey } from "../middleware/requireApiKey.js";
import { validate } from "../middleware/validate.js";
import { getLatestReports, saveReport } from "./reportService.js";
import { getWeather } from "./weatherService.js";

const weatherSchema = z.strictObject({
  lat: z.string().trim().min(1).pipe(z.coerce.number().min(-90).max(90)),
  lon: z.string().trim().min(1).pipe(z.coerce.number().min(-180).max(180)),
});

const reportSchema = z.strictObject({
  location: z.string().trim().min(1).max(100),
  temperature: z.number(),
  note: z.string().max(500).optional(),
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

sampleRouter.post(
  "/write/reports",
  requireApiKey("write"),
  rateLimit,
  validate(reportSchema),
  async (req, res) => {
    const report = await saveReport(req.apiKey.userId, req.valid);
    res.status(201).json(report);
  }
);

sampleRouter.get(
  "/read/reports",
  requireApiKey("read"),
  rateLimit,
  async (req, res) => {
    const reports = await getLatestReports(req.apiKey.userId);
    res.json({ reports });
  }
);
