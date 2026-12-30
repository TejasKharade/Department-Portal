require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const CourseSyllabus = require("../models/CourseSyllabus");
const modules = require("./theoryData/tocSyllabus");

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
