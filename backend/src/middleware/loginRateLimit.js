const { createHash } = require("node:crypto");
const LoginLimit = require("../models/LoginLimit");

const WINDOW_MS = 15 * 60 * 1000;
const ACCOUNT_LIMIT = 5;
const IP_LIMIT = 100;
const EPOCH = new Date(0);

function limitKey(value) {
  return createHash("sha256").update(value).digest("hex");
}

// Reserve an attempt atomically, including when requests arrive concurrently.
async function reserveAttempt(key, limit, now = new Date()) {
  const nextExpiry = new Date(now.getTime() + WINDOW_MS);
  const pipeline = [
    { $set: {
      wasBlocked: { $gt: [{ $ifNull: ["$blockedUntil", EPOCH] }, now] },
      expired: { $lte: [{ $ifNull: ["$expiresAt", EPOCH] }, now] }
    } },
    { $set: {
      attempts: { $cond: ["$wasBlocked", "$attempts", {
        $cond: ["$expired", 1, { $add: [{ $ifNull: ["$attempts", 0] }, 1] }]
      }] },
      expiresAt: { $cond: ["$expired", nextExpiry, "$expiresAt"] },
      blockedUntil: { $cond: ["$expired", null, "$blockedUntil"] }
    } },
    { $set: {
      blockedUntil: { $cond: [
        { $and: [{ $not: ["$wasBlocked"] }, { $gte: ["$attempts", limit] }] },
        nextExpiry, "$blockedUntil"
      ] },
      expiresAt: { $cond: [
        { $and: [{ $not: ["$wasBlocked"] }, { $gte: ["$attempts", limit] }] },
        nextExpiry, "$expiresAt"
      ] }
    } },
    { $unset: "expired" }
  ];

  try {
    return await LoginLimit.collection.findOneAndUpdate(
      { _id: key }, pipeline, { upsert: true, returnDocument: "after", includeResultMetadata: false }
    );
  } catch (error) {
    // Two first attempts can race to create the same document.
    if (error.code !== 11000) throw error;
    return LoginLimit.collection.findOneAndUpdate(
      { _id: key }, pipeline, { returnDocument: "after", includeResultMetadata: false }
    );
  }
}

function sendLimited(res, until, scope = "account") {
  const seconds = Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 1000));
  return res.set("Retry-After", String(seconds)).status(429).json({
    success: false,
    message: "Too many login attempts. Please try again after the timer ends.",
    retryAfterSeconds: seconds,
    scope
  });
}

function loginRateLimit(role, idField) {
  return async (req, res, next) => {
    const id = req.body?.[idField];
    const password = req.body?.password;
    if (typeof id !== "string" || !id.trim() || id.length > 128 ||
        typeof password !== "string" || !password || password.length > 1024) {
      return res.status(400).json({ success: false, message: "Valid login ID and password are required" });
    }

    try {
      const ipLimit = await reserveAttempt(limitKey(`ip:${req.ip}`), IP_LIMIT);
      if (ipLimit.wasBlocked) return sendLimited(res, ipLimit.blockedUntil, "ip");

      const accountKey = limitKey(`account:${role}:${id.trim().toUpperCase()}`);
      const accountLimit = await reserveAttempt(accountKey, ACCOUNT_LIMIT);
      if (accountLimit.wasBlocked) return sendLimited(res, accountLimit.blockedUntil);

      const originalJson = res.json.bind(res);
      res.json = async (body) => {
        if (res.statusCode === 200) {
          try {
            await LoginLimit.collection.deleteOne({ _id: accountKey });
          } catch {
            console.error("Could not reset login attempt counter");
          }
        } else if (res.statusCode === 401 && accountLimit.attempts >= ACCOUNT_LIMIT) {
          res.json = originalJson;
          return sendLimited(res, accountLimit.blockedUntil);
        }
        return originalJson(body);
      };
      return next();
    } catch (error) {
      console.error("Login rate limiter unavailable:", error.message);
      return res.status(503).json({ success: false, message: "Sign in is temporarily unavailable. Please try again." });
    }
  };
}

module.exports = { loginRateLimit };
