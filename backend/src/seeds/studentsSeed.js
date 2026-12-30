require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const Student = require("../models/student");

const students = [
  {
    name: "Tejas Kharade",
    prn: "F24AD035",
    rollNo: "34135",
    batch: "L",
    assignedTrack: "FDE_BDF"
  },
  {
    name: "Student F24AD036",
    prn: "F24AD036",
    rollNo: "34136",
    batch: "K",
    assignedTrack: "IRT_3DV"
  }
];

async function seedStudents() {
  try {
    await connectDB();

    const initialPassword = process.env.DEV_INITIAL_PASSWORD;

    if (!initialPassword) {
      throw new Error("DEV_INITIAL_PASSWORD is missing from backend/.env");
    }

    const operations = [];

    for (const student of students) {
      const passwordHash = await bcrypt.hash(initialPassword, 12);

      // Add the initial password only if this student doesn't have one.
      await Student.updateOne(
        {
          prn: student.prn,
          $or: [
            { passwordHash: { $exists: false } },
            { passwordHash: null }
          ]
        },
        {
          $set: { passwordHash }
        }
      );

      operations.push({
        updateOne: {
          filter: { prn: student.prn },
          update: {
            $set: {
              name: student.name,
              rollNo: student.rollNo,
              assignedTrack: student.assignedTrack,
              ...(student.email ? { email: student.email } : {}),
              ...(student.batch ? { batch: student.batch } : {})
            },
            $setOnInsert: {
              prn: student.prn,
              passwordHash
            }
          },
          upsert: true
        }
      });
    }

    const result = await Student.bulkWrite(operations);

    console.log(`Inserted: ${result.upsertedCount}`);
    console.log(`Modified: ${result.modifiedCount}`);
    console.log(`Matched: ${result.matchedCount}`);

    process.exitCode = 0;
  } catch (error) {
    console.error(`Student seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedStudents();
