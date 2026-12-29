import mongoose from "mongoose";
import { RequestLog } from "../models/requestLogModel.js";

const BLOCKED = [401, 403, 429];
const isBlocked = { $cond: [{ $in: ["$status", BLOCKED] }, 1, 0] };
const totals = { total: { $sum: 1 }, blocked: { $sum: isBlocked } };

export const createRequestLog = (data) => RequestLog.create(data);

export async function findUsage(userId, from) {
  const [usage] = await RequestLog.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: from } } },
    {
      $facet: {
        summary: [{ $group: { _id: null, ...totals, averageLatencyMs: { $avg: "$latencyMs" } } }],
        byDay: [
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              ...totals,
            },
          },
        ],
        byKey: [{ $group: { _id: "$keyId", ...totals } }, { $sort: { total: -1 } }],
      },
    },
  ]);

  return usage;
}

export async function findRequestLogs({ userId, keyId, result, page, pageSize }) {
  const filter = { userId };
  if (keyId) filter.keyId = keyId;
  if (result === "blocked") filter.status = { $in: BLOCKED };
  if (result === "accepted") filter.status = { $nin: BLOCKED };

  const [logs, count] = await Promise.all([
    RequestLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    RequestLog.countDocuments(filter),
  ]);

  return { logs, count };
}
