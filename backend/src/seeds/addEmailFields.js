require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Student = require("../models/student");
const Faculty = require("../models/Faculty");

async function addEmailFields() {
  try {
    await connectDB();
    for (const model of [Student, Faculty]) {
      const result = await model.collection.updateMany(
        { email: { $exists: false } },
        { $set: { email: null } }
      );
      await model.collection.createIndex({ email: 1 }, {
        unique: true,
        partialFilterExpression: { email: { $type: "string" } }
      });
      console.log(`${model.modelName}: ${result.modifiedCount} missing email fields initialized.`);
    }
  } catch (error) {
    console.error(`Email field setup failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

addEmailFields();
