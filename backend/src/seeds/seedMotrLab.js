require("dotenv").config();
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import LabAssignment from "../models/LabAssignment.js";
import experiments from "./labData/motrLab.js";

async function seedMotrLab() {
  try {
    await connectDB();
    const result = await LabAssignment.bulkWrite(experiments.map((experiment) => ({
      updateOne: {
        filter: { courseCode: "2606MD32", track: "ALL", part: null, title: experiment.title },
        update: {
          $set: {
            description: experiment.description
          },
          $setOnInsert: { dueDate: null, isPublished: false, isActive: true }
        },
        upsert: true
      }
    })));
    console.log(`MOTRL experiments inserted: ${result.upsertedCount}; matched: ${result.matchedCount}`);
  } catch (error) {
    console.error(`MOTRL seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMotrLab();
