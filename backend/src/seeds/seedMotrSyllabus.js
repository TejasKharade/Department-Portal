require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const CourseSyllabus = require("../models/CourseSyllabus");
const modules = require("./theoryData/motrSyllabus");

async function seedMotrSyllabus() {
  try {
    await connectDB();
    const course = await Course.findOne({ code: "2606MD15", isActive: true, isLab: false });
    if (!course) throw new Error("Active MOTR theory course 2606MD15 not found");
    await CourseSyllabus.updateOne(
      { courseCode: course.code },
      { $set: { modules } },
      { upsert: true, runValidators: true }
    );
    console.log(`MOTR syllabus saved with ${modules.length} modules.`);
  } catch (error) {
    console.error(`MOTR syllabus seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMotrSyllabus();
