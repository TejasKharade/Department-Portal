require("dotenv").config();
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Course from "../models/Course.js";
import CourseSyllabus from "../models/CourseSyllabus.js";
import modules from "./theoryData/fdeSyllabus.js";

async function seedFdeSyllabus() {
  try {
    await connectDB();
    const course = await Course.findOne({ code: "2646PE13", isActive: true, isLab: false });
    if (!course) throw new Error("Active FDE theory course 2646PE13 not found");
    await CourseSyllabus.updateOne(
      { courseCode: course.code },
      { $set: { modules } },
      { upsert: true, runValidators: true }
    );
    console.log(`FDE syllabus saved with ${modules.length} modules.`);
  } catch (error) {
    console.error(`FDE syllabus seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedFdeSyllabus();
