const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

const studentRoutes = require("./routes/studentRoutes.js");
const submissionRoutes = require("./routes/submissionRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const leaveRequestRoutes = require("./routes/leaveRequestRoutes");
const authRoutes = require("./routes/authRoutes");
const studyMaterialRoutes = require("./routes/studyMaterialRoutes");

console.log(process.env.CLIENT_URL)

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];

  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    dbState: states[mongoose.connection.readyState] ?? "unknown"
  });
});

app.use("/api/students", studentRoutes);
app.use("/api/students", submissionRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api", leaveRequestRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/study-materials", studyMaterialRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use((err, req, res, next) => {
  console.error(err.message);

  res.status(err.status || 500).json({
    success: false,
    message: "Request failed"
  });
});

module.exports = app;




