import mongoose from "mongoose";

const apiKeySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    prefix: {
      type: String,
      required: true,
    },
    keyHash: {
      type: String,
      required: true,
      unique: true,
    },
    previousHash: {
      type: String,
      index: true,
    },
    previousExpiresAt: Date,
    scopes: {
      type: [String],
      enum: ["read", "write"],
      required: true,
    },
    limitPerMinute: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active",
    },
    expiresAt: {
      type: Date,
    },

    lastUsedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

export const ApiKey = mongoose.model("ApiKey", apiKeySchema);
