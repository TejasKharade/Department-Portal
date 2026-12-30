require("dotenv").config();
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import LabAssignment from "../models/LabAssignment.js";
import tutorials from "./labData/fintechTutorial.js";

async function seedFintechTutorial() {
  try {
    await connectDB();
    const result = await LabAssignment.bulkWrite(tutorials.map((tutorial) => ({
      updateOne: {
        filter: { courseCode: "2606MD52", track: "ALL", part: null, title: tutorial.title },
        update: {
          $set: { description: tutorial.description },
          $setOnInsert: { dueDate: null, isPublished: false, isActive: true }
        },
        upsert: true
      }
    })));
    console.log(`Fintech tutorials inserted: ${result.upsertedCount}; matched: ${result.matchedCount}`);
  } catch (error) {
    console.error(`Fintech tutorial seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedFintechTutorial();
