require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const CourseSyllabus = require("../models/CourseSyllabus");
const modules = require("./theoryData/fintechSyllabus");

async function seedFintechSyllabus() {
  try {
    await connectDB();
    const course = await Course.findOne({ code: "2606MD12", isActive: true, isLab: false });
    if (!course) throw new Error("Active FinTech theory course 2606MD12 not found");
    await CourseSyllabus.updateOne(
      { courseCode: course.code },
      { $set: { modules } },
      { upsert: true, runValidators: true }
    );
    console.log(`FinTech syllabus saved with ${modules.length} modules.`);
  } catch (error) {
    console.error(`FinTech syllabus seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedFintechSyllabus();
