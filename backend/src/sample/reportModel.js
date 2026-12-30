import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  location: { type: String, required: true },
  temperature: { type: Number, required: true },
  note: { type: String },
  createdAt: { type: Date, default: Date.now },
});

reportSchema.index({ userId: 1, createdAt: -1 });

export const Report = mongoose.model("Report", reportSchema);
