import "dotenv/config";

<<<<<<< HEAD
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Course from "../models/Course.js";
=======
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const mdmCourses = require("./mdmCourses");
>>>>>>> origin/main

const courses = [
  { code: "2646PC11", name: "Natural Language Processing", displayAbbr: "NLP", category: "CORE", isLab: false, isActive: true, track: "ALL" },
  { code: "2646PC12", name: "Theory of Computation", displayAbbr: "ToC", category: "CORE", isLab: false, isActive: true, track: "ALL" },
  { code: "2646PC13", name: "Natural Language Processing Lab", displayAbbr: "NLPL", category: "LAB", isLab: true, isActive: true, track: "ALL" },
  { code: "2646PE11", name: "Soft Computing", displayAbbr: "SC", category: "PE_II", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE12", name: "Strategic Decision-Making in Interactive Environments", displayAbbr: "SDME", category: "PE_II", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE13", name: "Frontend Development Essentials", displayAbbr: "FDE", category: "PE_II", isLab: false, isActive: true, track: "FDE_BDF" },
  { code: "2646PE14", name: "Network Security Fundamentals", displayAbbr: "NSF", category: "PE_II", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE15", name: "Image Recognition Techniques", displayAbbr: "IRT", category: "PE_II", isLab: false, isActive: true, track: "IRT_3DV" },
  { code: "2646PE21", name: "High Performance Computing", displayAbbr: "HPC", category: "PE_III", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE22", name: "Augmented Reality Systems and Applications", displayAbbr: "ARSA", category: "PE_III", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE23", name: "Backend Development Fundamentals", displayAbbr: "BDF", category: "PE_III", isLab: false, isActive: true, track: "FDE_BDF" },
  { code: "2646PE24", name: "Application Security", displayAbbr: "AS", category: "PE_III", isLab: false, isActive: false, track: "NONE" },
  { code: "2646PE25", name: "3D Vision and Depth Perception", displayAbbr: "3DV&DP", category: "PE_III", isLab: false, isActive: true, track: "IRT_3DV" },
  { code: "2646PE31", name: "Program Elective - II and III Lab", displayAbbr: "PEL-II", category: "LAB", isLab: true, isActive: true, track: "ALL" },
  { code: "2606MD1X", name: "Multidisciplinary Minor", displayAbbr: "MDM-4", category: "MDM", isLab: false, isActive: false, track: "ALL" },
  { code: "2606MDXX", name: "Multidisciplinary Minor Tutorial", displayAbbr: "MDM-4 Tut", category: "LAB", isLab: true, isActive: false, track: "ALL" },
  ...mdmCourses,
  { code: "2606OE51", name: "Open Elective-IV", displayAbbr: "OE-IV", category: "OE", isLab: false, isActive: true, track: "ALL" }
];

async function seedCourses() {
  try {
    await connectDB();

    const operations = courses.map((course) => ({
      updateOne: {
        filter: { code: course.code },
        update: { $set: course },
        upsert: true
      }
    }));

    const result = await Course.bulkWrite(operations);

    console.log(`Inserted: ${result.upsertedCount}`);
    console.log(`Modified: ${result.modifiedCount}`);
    console.log(`Matched: ${result.matchedCount}`);

    process.exitCode = 0;
  } catch (error) {
    console.error(`Course seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch (error) {
      console.error(`Disconnect failed: ${error.message}`);
      process.exitCode = 1;
    }
  }
}

seedCourses();
