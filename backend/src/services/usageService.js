import { findUserApiKeys, markKeyUsed } from "../repositories/apiKeyRepository.js";
import { createRequestLog, findRequestLogs, findUsage } from "../repositories/requestLogRepository.js";

const DAY = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 20;

export async function recordRequest(apiKey, data) {
  await createRequestLog({ ...data, userId: apiKey.userId, keyId: apiKey.id });
  if (data.status < 400) await markKeyUsed(apiKey.id);
}

export async function getUsage(userId, days) {
  const today = new Date().setUTCHours(0, 0, 0, 0);
  const from = new Date(today - (days - 1) * DAY);

  const [usage, apiKeys] = await Promise.all([findUsage(userId, from), findUserApiKeys(userId)]);
  const { total = 0, blocked = 0, averageLatencyMs = 0 } = usage.summary[0] ?? {};

  return {
    total,
    blocked,
    averageLatencyMs: Math.round(averageLatencyMs),
    byDay: fillDays(usage.byDay, from, days),
    byKey: usage.byKey.map((row) => ({
      keyId: String(row._id),
      name: apiKeys.find((key) => key.id === String(row._id))?.name ?? "Unknown key",
      total: row.total,
      blocked: row.blocked,
    })),
  };
}

// Days without requests are missing from the database result, so add them as 0.
function fillDays(rows, from, days) {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(from.getTime() + i * DAY).toISOString().slice(0, 10);
    const { total = 0, blocked = 0 } = rows.find((row) => row._id === date) ?? {};
    return { date, accepted: total - blocked, blocked };
  });
}

export async function getLogs(userId, { keyId, result, page }) {
  const { logs, count } = await findRequestLogs({ userId, keyId, result, page, pageSize: PAGE_SIZE });
  return { logs, page, totalPages: Math.ceil(count / PAGE_SIZE) };
}
