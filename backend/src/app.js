import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import studentRoutes from "./routes/studentRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import facultyRoutes from "./routes/facultyRoutes.js";
import leaveRequestRoutes from "./routes/leaveRequestRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import studyMaterialRoutes from "./routes/studyMaterialRoutes.js";
import achievementRoutes from "./routes/achievementRoutes.js";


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
app.use("/api/students", achievementRoutes);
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

export default app;




