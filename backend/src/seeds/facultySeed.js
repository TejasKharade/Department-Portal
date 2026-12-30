require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const Faculty = require("../models/Faculty");

const faculty = [
  {
    facultyId: "FAC001",
    name: "Sample Faculty A"
  },
  {
    facultyId: "FAC002",
    name: "Sample Faculty B"
  }
];

async function seedFaculty() {
  try {
    await connectDB();

    const initialPassword = process.env.FACULTY_INITIAL_PASSWORD;

    if (!initialPassword) {
      throw new Error("FACULTY_INITIAL_PASSWORD is missing from backend/.env");
    }

    const operations = [];

    for (const member of faculty) {
      const passwordHash = await bcrypt.hash(initialPassword, 12);

      // Add the initial password only if this faculty account doesn't have one.
      await Faculty.updateOne(
        {
          facultyId: member.facultyId,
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
          filter: { facultyId: member.facultyId },
          update: {
            $set: {
              name: member.name,
              ...(member.email ? { email: member.email } : {})
            },
            $setOnInsert: {
              facultyId: member.facultyId,
              passwordHash
            }
          },
          upsert: true
        }
      });
    }

    const result = await Faculty.bulkWrite(operations);

    console.log(`Inserted: ${result.upsertedCount}`);
    console.log(`Modified: ${result.modifiedCount}`);
    console.log(`Matched: ${result.matchedCount}`);

    process.exitCode = 0;
  } catch (error) {
    console.error(`Faculty seed failed: ${error.message}`);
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

seedFaculty();
