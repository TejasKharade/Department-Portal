require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Faculty = require("../models/Faculty");

// Only rotate accounts still using the old prototype initial password.
async function migrateFacultyInitialPassword() {
  try {
    const oldPassword = process.env.DEV_INITIAL_PASSWORD;
    const newPassword = process.env.FACULTY_INITIAL_PASSWORD;
    if (!oldPassword || !newPassword || oldPassword === newPassword) {
      throw new Error("Set distinct DEV_INITIAL_PASSWORD and FACULTY_INITIAL_PASSWORD values in backend/.env");
    }
    await connectDB();
    const faculty = await Faculty.find({}).select("+passwordHash");
    let updated = 0;
    for (const member of faculty) {
      if (!member.passwordHash || !(await bcrypt.compare(oldPassword, member.passwordHash))) continue;
      const passwordHash = await bcrypt.hash(newPassword, 12);
      const result = await Faculty.updateOne(
        { _id: member._id, passwordHash: member.passwordHash },
        { $set: { passwordHash } }
      );
      updated += result.modifiedCount;
    }
    console.log(`Faculty accounts moved to the new initial password: ${updated}`);
  } catch (error) {
    console.error(`Faculty password migration failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

migrateFacultyInitialPassword();
