require("dotenv").config();
const { randomInt } = require("node:crypto");
const dns = require("node:dns");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const Student = require("../models/student");
const mdmCourses = require("./mdmCourses");

// Prototype only. Existing MDM choices are preserved on every run.
async function setupMdmPrototype() {
  try {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing");
    dns.setServers((process.env.MONGO_DNS_SERVERS || "1.1.1.1,8.8.8.8")
      .split(",").map((s) => s.trim()).filter(Boolean));
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
    await Course.bulkWrite(mdmCourses.map((course) => ({
      updateOne: {
        filter: { code: course.code },
        update: { $set: course },
        upsert: true
      }
    })));
    await Course.updateMany(
      { code: { $in: ["2606MD1X", "2606MDXX"] } },
      { $set: { isActive: false } }
    );
    const students = await Student.find({
      $or: [{ assignedMdmCourseCode: null }, { assignedMdmCourseCode: "" }]
    }).select("_id");
    const subjects = ["2606MD12", "2606MD15"];
    let assigned = 0;
    for (const student of students) {
      const result = await Student.updateOne({
        _id: student._id,
        $or: [{ assignedMdmCourseCode: null }, { assignedMdmCourseCode: "" }]
      }, {
        $set: { assignedMdmCourseCode: subjects[randomInt(subjects.length)] }
      });
      assigned += result.modifiedCount;
    }
    console.log(`MDM courses configured: ${mdmCourses.length}; students assigned: ${assigned}`);
  } catch (error) {
    console.error(`MDM prototype setup failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

setupMdmPrototype();
