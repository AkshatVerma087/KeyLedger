import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  refreshHash: { type: String, required: true, unique: true },
  usedHashes: { type: [String], index: true },
  lastRotatedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const Session = mongoose.model("Session", sessionSchema);