require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const CourseSyllabus = require("../models/CourseSyllabus");
const modules = require("./theoryData/vision3dSyllabus");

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
