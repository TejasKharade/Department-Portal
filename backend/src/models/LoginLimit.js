const mongoose = require("mongoose");

const loginLimitSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  attempts: Number,
  blockedUntil: Date,
  expiresAt: { type: Date, required: true },
  wasBlocked: Boolean
}, { versionKey: false });

loginLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("LoginLimit", loginLimitSchema);
