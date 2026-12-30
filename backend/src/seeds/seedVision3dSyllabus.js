require("dotenv").config();
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Course from "../models/Course.js";
import CourseSyllabus from "../models/CourseSyllabus.js";
import modules from "./theoryData/vision3dSyllabus.js";

async function seedVision3dSyllabus() {
  try {
    await connectDB();
    const course = await Course.findOne({ code: "2646PE25", isActive: true, isLab: false });
    if (!course) throw new Error("Active 3D Vision theory course 2646PE25 not found");
    await CourseSyllabus.updateOne(
      { courseCode: course.code },
      { $set: { modules } },
      { upsert: true, runValidators: true }
    );
    console.log(`3D Vision syllabus saved with ${modules.length} modules.`);
  } catch (error) {
    console.error(`3D Vision syllabus seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedVision3dSyllabus();
