import mongoose from "mongoose";

const loginLimitSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  attempts: Number,
  blockedUntil: Date,
  expiresAt: { type: Date, required: true },
  wasBlocked: Boolean
}, { versionKey: false });

loginLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("LoginLimit", loginLimitSchema);
