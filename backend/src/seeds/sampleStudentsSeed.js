require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const dns = require("node:dns");
const Student = require("../models/student");

// Prototype records. Existing PRNs or roll numbers are left untouched.
const samples = [
  { suffix: 37, name: "Aarav Patil", batch: "M", assignedTrack: "FDE_BDF" },
  { suffix: 38, name: "Ananya Joshi", batch: "N", assignedTrack: "IRT_3DV" },
  { suffix: 39, name: "Aditya Deshmukh", batch: "K", assignedTrack: "FDE_BDF" },
  { suffix: 40, name: "Ishita Kulkarni", batch: "L", assignedTrack: "IRT_3DV" },
  { suffix: 41, name: "Rohan Shinde", batch: "N", assignedTrack: "FDE_BDF" },
  { suffix: 42, name: "Meera Pawar", batch: "M", assignedTrack: "IRT_3DV" },
  { suffix: 43, name: "Arjun Jadhav", batch: "L", assignedTrack: "FDE_BDF" },
  { suffix: 44, name: "Sneha More", batch: "K", assignedTrack: "IRT_3DV" },
  { suffix: 45, name: "Kabir Rao", batch: "M", assignedTrack: "FDE_BDF" },
  { suffix: 46, name: "Diya Shah", batch: "L", assignedTrack: "IRT_3DV" },
  { suffix: 47, name: "Neel Gaikwad", batch: "K", assignedTrack: "FDE_BDF" },
  { suffix: 48, name: "Avni Nair", batch: "N", assignedTrack: "IRT_3DV" }
];

async function seedSampleStudents() {
  try {
    if (!process.env.MONGO_URI || !process.env.DEV_INITIAL_PASSWORD) {
      throw new Error("MONGO_URI and DEV_INITIAL_PASSWORD are required in backend/.env");
    }
    dns.setServers((process.env.MONGO_DNS_SERVERS || "1.1.1.1,8.8.8.8").split(",").map((s) => s.trim()).filter(Boolean));
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    let inserted = 0;
    let skipped = 0;
    for (const { suffix, ...student } of samples) {
      const prn = `F24AD${String(suffix).padStart(3, "0")}`;
      const rollNo = `341${String(suffix).padStart(2, "0")}`;
      if (await Student.exists({ $or: [{ prn }, { rollNo }] })) {
        skipped++;
        continue;
      }
      const passwordHash = await bcrypt.hash(process.env.DEV_INITIAL_PASSWORD, 12);
      try {
        await Student.create({ ...student, prn, rollNo, passwordHash });
        inserted++;
      } catch (error) {
        if (error.code === 11000) skipped++;
        else throw error;
      }
    }
    console.log(`Sample students inserted: ${inserted}; existing IDs skipped: ${skipped}`);
  } catch (error) {
    console.error(`Sample student seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedSampleStudents();
