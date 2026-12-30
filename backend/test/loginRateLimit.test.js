const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, createHash } = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const LoginLimit = require("../src/models/LoginLimit");
const { loginRateLimit } = require("../src/middleware/loginRateLimit");

test("login cooldown and successful reset", { skip: process.env.RUN_MONGO_TESTS !== "1" }, async () => {
  const id = `test-${randomUUID()}`;
  const ip = `test-ip-${randomUUID()}`;
  const hash = (value) => createHash("sha256").update(value).digest("hex");
  const keys = [hash(`ip:${ip}`), hash(`account:student:${id.toUpperCase()}`),
    hash(`account:faculty:${id.toUpperCase()}`)];
  let server;
  try {
    require("node:dns").setServers((process.env.MONGO_DNS_SERVERS || "1.1.1.1,8.8.8.8")
      .split(",").map((server) => server.trim()).filter(Boolean));
    await mongoose.connect(process.env.MONGO_URI);
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      Object.defineProperty(req, "ip", { value: ip });
      next();
    });
    const respond = (req, res) => res.status(req.body.valid ? 200 : 401).json({ success: !!req.body.valid });
    app.post("/student", loginRateLimit("student", "id"), respond);
    app.post("/faculty", loginRateLimit("faculty", "id"), respond);
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const login = (role, valid = false) => fetch(`${base}/${role}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, password: "test-only", valid })
    });
    for (let i = 0; i < 4; i++) assert.equal((await login("student")).status, 401);
    assert.equal((await login("student", true)).status, 200);
    for (let i = 0; i < 4; i++) assert.equal((await login("student")).status, 401);
    const limited = await login("student");
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
    const body = await limited.json();
    assert.ok(body.retryAfterSeconds <= 900 && body.retryAfterSeconds > 890);
    assert.equal((await login("student", true)).status, 429);
    assert.equal((await login("faculty", true)).status, 200);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) {
      await LoginLimit.collection.deleteMany({ _id: { $in: keys } });
    }
    await mongoose.disconnect();
  }
});
