require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const LabAssignment = require("../models/LabAssignment");
const experiments = require("./labData/motrLab");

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
