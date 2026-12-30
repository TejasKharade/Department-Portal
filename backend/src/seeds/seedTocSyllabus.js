require("dotenv").config();
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Course from "../models/Course.js";
import CourseSyllabus from "../models/CourseSyllabus.js";
import modules from "./theoryData/tocSyllabus.js";

async function seedTocSyllabus() {
  try {
    await connectDB();
    const course = await Course.findOne({ code: "2646PC12", isActive: true, isLab: false });
    if (!course) throw new Error("Active TOC theory course 2646PC12 not found");
    await CourseSyllabus.updateOne(
      { courseCode: course.code },
      { $set: { modules } },
      { upsert: true, runValidators: true }
    );
    console.log(`TOC syllabus saved with ${modules.length} modules.`);
  } catch (error) {
    console.error(`TOC syllabus seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedTocSyllabus();
