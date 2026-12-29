require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const LabAssignment = require("../models/LabAssignment");
const tutorials = require("./labData/fintechTutorial");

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
