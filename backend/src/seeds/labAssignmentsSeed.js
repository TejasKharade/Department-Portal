import "dotenv/config";

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import LabAssignment from "../models/LabAssignment.js";

// Import lab experiment data
import fdeLab from "./labData/fdeLab.js";
import bdfLab from "./labData/bdfLab.js";
import irtLab from "./labData/irtLab.js";
import visionLab from "./labData/visionLab.js";
import nlpLab from "./labData/nlpLab.js";

// Lab metadata
const labs = [
  {
    courseCode: "2646PE31",
    track: "FDE_BDF",
    part: "PE_II",
    experiments: fdeLab
  },
  {
    courseCode: "2646PE31",
    track: "FDE_BDF",
    part: "PE_III",
    experiments: bdfLab
  },
  {
    courseCode: "2646PE31",
    track: "IRT_3DV",
    part: "PE_II",
    experiments: irtLab
  },
  {
    courseCode: "2646PE31",
    track: "IRT_3DV",
    part: "PE_III",
    experiments: visionLab
  },
  {
    courseCode: "2646PC13",
    track: "ALL",
    part: null,
    experiments: nlpLab
  }
];

async function seedLabAssignments() {
  try {
    await connectDB();

    const operations = labs.flatMap((lab) =>
      lab.experiments.map((experiment) => ({
        updateOne: {
          filter: {
            courseCode: lab.courseCode,
            track: lab.track,
            part: lab.part,
            title: experiment.title
          },

          update: {
            $set: {
              description: experiment.description
            },

            $setOnInsert: {
              courseCode: lab.courseCode,
              track: lab.track,
              part: lab.part,
              title: experiment.title,
              dueDate: null,
              isPublished: false,
              isActive: true
            }
          },

          upsert: true
        }
      }))
    );

    const result = await LabAssignment.bulkWrite(operations);

    console.log(`Total operations: ${operations.length}`);
    console.log(`Inserted: ${result.upsertedCount}`);
    console.log(`Modified: ${result.modifiedCount}`);
    console.log(`Matched: ${result.matchedCount}`);

    process.exitCode = 0;
  } catch (error) {
    console.error(`Lab assignment seed failed: ${error.message}`);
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

seedLabAssignments();
