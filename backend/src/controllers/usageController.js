import { toRequestLogDto } from "../dto/requestLogDto.js";
import * as usageService from "../services/usageService.js";

export async function getUsage(req, res) {
  const usage = await usageService.getUsage(req.auth.userId, req.valid.days);
  res.json(usage);
}

export async function getLogs(req, res) {
  const { logs, page, totalPages } = await usageService.getLogs(req.auth.userId, req.valid);
  res.json({ logs: logs.map(toRequestLogDto), page, totalPages });
}
