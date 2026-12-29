import mongoose from "mongoose";

const THIRTY_DAYS = 30 * 24 * 60 * 60;

const requestLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  keyId: { type: mongoose.Schema.Types.ObjectId, required: true },
  method: { type: String, required: true },
  path: { type: String, required: true },
  status: { type: Number, required: true },
  latencyMs: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now, expires: THIRTY_DAYS },
});

requestLogSchema.index({ userId: 1, createdAt: -1 });

export const RequestLog = mongoose.model("RequestLog", requestLogSchema);
